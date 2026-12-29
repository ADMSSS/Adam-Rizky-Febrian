'use client';

import { useState, type FormEvent } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import { Inline3DCanvas } from '@/components/three/Inline3DCanvas';
import { soundEngine } from '@/lib/audio/synth';
import type { SiteSettingsDTO } from '@/lib/types';

interface LetsGetToWorkSectionProps {
  readonly settings: SiteSettingsDTO;
}

const INQUIRY_OPTIONS = [
  'Web & Software',
  'Android & Mobile',
  'Game Dev & 3D',
  'AI & Visual Design',
  'Full-Time Role / Multi-Discipline',
] as const;

export function LetsGetToWorkSection({ settings }: LetsGetToWorkSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState<string>(INQUIRY_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(settings.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: mailto still available
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorText('');

    if (name.trim().length < 2) {
      setErrorText('Please enter your name.');
      setStatus('error');
      return;
    }
    if (!email.includes('@')) {
      setErrorText('Please enter a valid email address.');
      setStatus('error');
      return;
    }
    if (message.trim().length < 10) {
      setErrorText('Please share at least 10 characters about your project or role.');
      setStatus('error');
      return;
    }

    setStatus('submitting');
    soundEngine.playClick();

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          inquiryType,
          message: message.trim(),
          website,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        setErrorText(json.error ?? 'Could not send message. Please try again.');
        setStatus('error');
        return;
      }

      setStatus('success');
      setName('');
      setEmail('');
      setMessage('');
      setWebsite('');
    } catch {
      setErrorText('Network error while sending message. Please try again.');
      setStatus('error');
    }
  };

  return (
    <section
      id="contact"
      className="mx-auto w-full max-w-7xl px-6 py-24 sm:px-10 lg:px-14"
    >
      <div className="relative overflow-hidden rounded-3xl border border-slate-border bg-obsidian-base">
        {/* Atmospheric Portrait OR 3D Character Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {settings.ctaBackdropType === 'image' && settings.ctaBackdropUrl ? (
            <img
              src={settings.ctaBackdropUrl}
              alt=""
              width={1600}
              height={900}
              loading="lazy"
              className="h-full w-full object-cover object-center opacity-45"
            />
          ) : settings.ctaBackdropType === 'glb' && settings.ctaBackdropUrl ? (
            <div className="absolute inset-0 opacity-75">
              <Inline3DCanvas
                modelUrl={settings.ctaBackdropUrl}
                config={settings.ctaBackdrop3dConfig}
                preset="crystal-polyhedron"
              />
            </div>
          ) : (
            <div className="absolute inset-0 opacity-55">
              <Inline3DCanvas
                preset="crystal-polyhedron"
                config={{ ...settings.ctaBackdrop3dConfig, scale: 1.25 }}
              />
            </div>
          )}

          {/* Directional obsidian gradient for guaranteed WCAG AA legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/80 to-obsidian/70" />
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-10 p-8 sm:p-12 lg:grid-cols-12 lg:p-16">
          <div className="flex flex-col justify-between gap-8 lg:col-span-6">
            <div className="space-y-5">
              <p className="font-mono text-xs uppercase tracking-[0.26em] text-gold">
                Hire or Collaborate
              </p>
              <h2 className="font-display text-4xl font-extrabold uppercase leading-[0.94] tracking-tight text-gold sm:text-6xl">
                {settings.ctaHeadline}
              </h2>
              <p className="max-w-md text-base leading-relaxed text-crisp/90">
                {settings.ctaSubcopy}
              </p>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-muted">
                Direct Email
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${settings.email}`}
                  className="font-mono text-sm text-pure underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold"
                >
                  {settings.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-border bg-obsidian/80 px-3.5 font-mono text-[11px] text-crisp transition-colors hover:border-gold hover:text-gold"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-4 rounded-2xl border border-slate-border bg-slate-surface/80 p-6 backdrop-blur-md sm:p-8"
            >
              {/* Hidden honeypot field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block font-mono text-xs uppercase tracking-[0.14em] text-crisp"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3.5 text-sm text-pure placeholder:text-slate-muted focus:border-gold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block font-mono text-xs uppercase tracking-[0.14em] text-crisp"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3.5 text-sm text-pure placeholder:text-slate-muted focus:border-gold"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-inquiry"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-[0.14em] text-crisp"
                >
                  Project / Inquiry Type
                </label>
                <select
                  id="contact-inquiry"
                  name="inquiryType"
                  value={inquiryType}
                  onChange={(e) => setInquiryType(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3.5 text-sm text-pure focus:border-gold"
                >
                  {INQUIRY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-[0.14em] text-crisp"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  placeholder="Tell me about your project, goals, or role..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-border bg-obsidian p-3.5 text-sm text-pure placeholder:text-slate-muted focus:border-gold"
                />
              </div>

              {status === 'error' && errorText ? (
                <p role="alert" className="font-mono text-xs text-gold-bright">
                  {errorText}
                </p>
              ) : null}

              {status === 'success' ? (
                <p role="status" className="rounded-lg border border-gold/50 bg-obsidian px-4 py-3 font-mono text-xs text-gold">
                  Message received. Thank you for reaching out.
                </p>
              ) : null}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-6 font-sans text-sm font-semibold text-obsidian transition-colors hover:bg-gold-bright disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {status === 'submitting' ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
