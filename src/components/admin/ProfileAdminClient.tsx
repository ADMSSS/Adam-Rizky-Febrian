'use client';

import { useState, type FormEvent } from 'react';
import { UploadDropzone } from './UploadDropzone';
import { Live3DStudio } from './Live3DStudio';
import type { CtaBackdropType, SiteSettingsDTO } from '@/lib/types';

interface ProfileAdminClientProps {
  readonly initialSettings: SiteSettingsDTO;
}

export function ProfileAdminClient({
  initialSettings,
}: ProfileAdminClientProps) {
  const [form, setForm] = useState<SiteSettingsDTO>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const update = <K extends keyof SiteSettingsDTO>(
    key: K,
    value: SiteSettingsDTO[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setStatus('idle');
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: form.displayName,
          footerWordmark: form.footerWordmark,
          availabilityEnabled: form.availabilityEnabled,
          availabilityText: form.availabilityText,
          heroLine1: form.heroLine1,
          heroLine2: form.heroLine2,
          heroLine3: form.heroLine3,
          aboutBio: form.aboutBio,
          showreelUrl: form.showreelUrl,
          showreelPosterUrl: form.showreelPosterUrl,
          ctaHeadline: form.ctaHeadline,
          ctaSubcopy: form.ctaSubcopy,
          ctaBackdropType: form.ctaBackdropType,
          ctaBackdropUrl: form.ctaBackdropUrl,
          ctaBackdrop3dConfig: form.ctaBackdrop3dConfig,
          email: form.email,
          githubUrl: form.githubUrl,
          linkedinUrl: form.linkedinUrl,
          fiverrUrl: form.fiverrUrl,
          upworkUrl: form.upworkUrl,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: SiteSettingsDTO;
        error?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        setErrorMsg(json.error ?? 'Failed to save settings.');
        setStatus('error');
        setSaving(false);
        return;
      }
      setForm(json.data);
      setStatus('saved');
    } catch {
      setErrorMsg('Network error while saving settings.');
      setStatus('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-gold">
            Profile &amp; Media
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-pure">
            Site Identity, Showreel &amp; Character Backdrop
          </h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-full bg-gold px-7 font-sans text-sm font-semibold text-obsidian hover:bg-gold-bright disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </header>

      {status === 'saved' ? (
        <p role="status" className="rounded-xl border border-gold/50 bg-obsidian-base px-4 py-3 font-mono text-xs text-gold">
          Settings saved and live on the portfolio.
        </p>
      ) : null}
      {status === 'error' ? (
        <p role="alert" className="font-mono text-xs text-gold-bright">
          {errorMsg}
        </p>
      ) : null}

      {/* Identity & Hero */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-lg font-bold text-pure">Identity &amp; Hero</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-name" className="mb-1 block font-mono text-xs text-crisp">
              Display Name
            </label>
            <input
              id="set-name"
              value={form.displayName}
              onChange={(e) => update('displayName', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-wordmark" className="mb-1 block font-mono text-xs text-crisp">
              Footer Giant Wordmark
            </label>
            <input
              id="set-wordmark"
              value={form.footerWordmark}
              onChange={(e) => update('footerWordmark', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-h1" className="mb-1 block font-mono text-xs text-crisp">
              Hero Line 1
            </label>
            <input
              id="set-h1"
              value={form.heroLine1}
              onChange={(e) => update('heroLine1', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-h2" className="mb-1 block font-mono text-xs text-crisp">
              Hero Line 2
            </label>
            <input
              id="set-h2"
              value={form.heroLine2}
              onChange={(e) => update('heroLine2', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-h3" className="mb-1 block font-mono text-xs text-crisp">
              Hero Line 3
            </label>
            <input
              id="set-h3"
              value={form.heroLine3}
              onChange={(e) => update('heroLine3', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-avail" className="mb-1 block font-mono text-xs text-crisp">
              Availability Badge Text
            </label>
            <input
              id="set-avail"
              value={form.availabilityText}
              onChange={(e) => update('availabilityText', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-crisp">
          <input
            type="checkbox"
            checked={form.availabilityEnabled}
            onChange={(e) => update('availabilityEnabled', e.target.checked)}
            className="h-4 w-4 accent-[#C5A059]"
          />
          Show availability badge on Hero
        </label>
        <div>
          <label htmlFor="set-bio" className="mb-1 block font-mono text-xs text-crisp">
            About Bio
          </label>
          <textarea
            id="set-bio"
            rows={3}
            value={form.aboutBio}
            onChange={(e) => update('aboutBio', e.target.value)}
            className="w-full rounded-lg border border-slate-border bg-obsidian p-3 text-sm text-pure"
          />
        </div>
      </section>

      {/* Showreel Video */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-lg font-bold text-pure">
          Adam-Style Showreel Video Preview
        </h2>
        <UploadDropzone
          label="Upload Showreel Video (.mp4 or .webm)"
          hint="Max 80 MB. Auto-plays muted on scroll."
          kind="video"
          folder="showreel"
          accept=".mp4,.webm"
          onUploaded={(url) => update('showreelUrl', url)}
        />
        <input
          value={form.showreelUrl}
          onChange={(e) => update('showreelUrl', e.target.value)}
          placeholder="Showreel URL (leave empty to show curated placeholder stage)"
          className="min-h-10 w-full rounded-lg border border-slate-border bg-obsidian px-3 font-mono text-xs text-pure"
        />
        <UploadDropzone
          label="Upload Showreel Poster Image (.webp/.png/.jpg)"
          hint="Optional thumbnail shown before showreel playback begins (Max 10 MB)."
          kind="image"
          folder="showreel"
          accept=".png,.jpg,.jpeg,.webp"
          onUploaded={(url) => update('showreelPosterUrl', url)}
        />
        <input
          value={form.showreelPosterUrl}
          onChange={(e) => update('showreelPosterUrl', e.target.value)}
          placeholder="Showreel Poster URL (optional)"
          className="min-h-10 w-full rounded-lg border border-slate-border bg-obsidian px-3 font-mono text-xs text-pure"
        />
      </section>

      {/* Let's Get to Work Portrait or 3D Character Backdrop */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-pure">
              Let&apos;s Get to Work Backdrop (Face Photo or 3D Character)
            </h2>
            <p className="text-xs text-slate-muted">
              Choose a portrait image, a clickable/animated 3D `.glb` character, or the default gold sculpture.
            </p>
          </div>
          <div className="flex gap-1.5">
            {(
              [
                { value: 'image', label: 'Portrait Photo' },
                { value: 'glb', label: '3D Character .glb' },
                { value: 'procedural', label: 'Default 3D' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('ctaBackdropType', opt.value as CtaBackdropType)}
                className={`min-h-10 rounded-lg border px-3 font-mono text-xs ${
                  form.ctaBackdropType === opt.value
                    ? 'border-gold bg-gold font-semibold text-obsidian'
                    : 'border-slate-border bg-obsidian text-crisp'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-cta-head" className="mb-1 block font-mono text-xs text-crisp">
              CTA Headline
            </label>
            <input
              id="set-cta-head"
              value={form.ctaHeadline}
              onChange={(e) => update('ctaHeadline', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-cta-sub" className="mb-1 block font-mono text-xs text-crisp">
              CTA Copy
            </label>
            <input
              id="set-cta-sub"
              value={form.ctaSubcopy}
              onChange={(e) => update('ctaSubcopy', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
        </div>

        {form.ctaBackdropType === 'image' ? (
          <div className="space-y-3">
            <UploadDropzone
              label="Upload Portrait Photo (.webp/.png/.jpg)"
              hint="Max 10 MB. Displayed behind Let's Get to Work with dark vignette."
              kind="image"
              folder="profile"
              accept=".png,.jpg,.jpeg,.webp"
              onUploaded={(url) => update('ctaBackdropUrl', url)}
            />
            {form.ctaBackdropUrl ? (
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-border bg-obsidian p-3">
                <img
                  src={form.ctaBackdropUrl}
                  alt="Portrait backdrop preview"
                  width={120}
                  height={80}
                  className="h-20 w-28 rounded-lg object-cover"
                />
                <button
                  type="button"
                  onClick={() => update('ctaBackdropUrl', '')}
                  className="min-h-10 rounded-lg border border-slate-border px-3 font-mono text-xs text-slate-muted hover:border-gold hover:text-gold"
                >
                  Clear Portrait
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {form.ctaBackdropType === 'glb' ? (
          <Live3DStudio
            bg3dType="glb"
            bg3dModelUrl={form.ctaBackdropUrl}
            bg3dPreset="crystal-polyhedron"
            bg3dConfig={form.ctaBackdrop3dConfig}
            onTypeChange={(nextType) =>
              update(
                'ctaBackdropType',
                nextType === 'glb' ? 'glb' : 'procedural'
              )
            }
            onModelUrlChange={(url) => update('ctaBackdropUrl', url)}
            onPresetChange={() => {}}
            onConfigChange={(cfg) => update('ctaBackdrop3dConfig', cfg)}
            folder="profile"
          />
        ) : null}
      </section>

      {/* Social & Freelance Links */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-lg font-bold text-pure">
          Social &amp; Freelance Links
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-email" className="mb-1 block font-mono text-xs text-crisp">
              Email
            </label>
            <input
              id="set-email"
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-github" className="mb-1 block font-mono text-xs text-crisp">
              GitHub URL
            </label>
            <input
              id="set-github"
              value={form.githubUrl}
              onChange={(e) => update('githubUrl', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-linkedin" className="mb-1 block font-mono text-xs text-crisp">
              LinkedIn URL
            </label>
            <input
              id="set-linkedin"
              value={form.linkedinUrl}
              onChange={(e) => update('linkedinUrl', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-fiverr" className="mb-1 block font-mono text-xs text-crisp">
              Fiverr URL (optional, auto-hidden when empty)
            </label>
            <input
              id="set-fiverr"
              value={form.fiverrUrl}
              onChange={(e) => update('fiverrUrl', e.target.value)}
              placeholder="https://www.fiverr.com/..."
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
          <div>
            <label htmlFor="set-upwork" className="mb-1 block font-mono text-xs text-crisp">
              Upwork URL (optional, auto-hidden when empty)
            </label>
            <input
              id="set-upwork"
              value={form.upworkUrl}
              onChange={(e) => update('upworkUrl', e.target.value)}
              placeholder="https://www.upwork.com/..."
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
