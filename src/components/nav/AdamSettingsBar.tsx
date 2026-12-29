'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, Volume2, VolumeX, Menu, X, RotateCcw } from 'lucide-react';
import { soundEngine } from '@/lib/audio/synth';
import {
  usePortfolioStore,
  type GraphicsQuality,
  type MotionMode,
} from '@/lib/store/portfolio-store';

const NAV_ITEMS = [
  { num: '01', label: 'Home', href: '/' },
  { num: '02', label: 'Work Archive', href: '/work' },
  { num: '03', label: 'Capabilities', href: '/#capabilities' },
  { num: '04', label: 'Experience', href: '/#experience' },
  { num: '05', label: 'Contact', href: '/#contact' },
] as const;

const QUALITY_OPTIONS: readonly { value: GraphicsQuality; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'off', label: 'Off' },
];

const MOTION_OPTIONS: readonly { value: MotionMode; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'reduced', label: 'Reduced' },
];

export function AdamSettingsBar() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const {
    shouldShowIntro,
    settingsOpen,
    setSettingsOpen,
    audioEnabled,
    toggleAudio,
    graphicsQuality,
    setGraphicsQuality,
    motionMode,
    setMotionMode,
    replayIntro,
  } = usePortfolioStore();

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  if (shouldShowIntro(pathname)) {
    return null;
  }

  return (
    <>
      <header className="fixed top-5 left-1/2 z-[60] -translate-x-1/2">
        <nav
          aria-label="Primary controls"
          className="flex items-center gap-1 rounded-full border border-slate-border bg-slate-surface/85 px-2 py-1.5 backdrop-blur-md"
        >
          <Link
            href="/"
            aria-label="Go to home"
            onClick={(e) => {
              soundEngine.playClick();
              setSettingsOpen(false);
              if (pathname === '/') {
                e.preventDefault();
                try {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } catch {
                  // Ignore in test environments
                }
              }
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full text-crisp transition-colors hover:bg-obsidian-base hover:text-gold"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            aria-label="Toggle audio"
            aria-pressed={audioEnabled}
            onClick={toggleAudio}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-obsidian-base ${
              audioEnabled ? 'text-gold' : 'text-slate-muted hover:text-crisp'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            ref={triggerRef}
            type="button"
            aria-label={settingsOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={settingsOpen}
            onClick={() => {
              soundEngine.playClick();
              setSettingsOpen(!settingsOpen);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full text-crisp transition-colors hover:bg-obsidian-base hover:text-gold"
          >
            {settingsOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {settingsOpen ? (
          <motion.div
            key="adam-settings-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/92 px-4 pt-20 pb-8 backdrop-blur-md"
            onClick={() => setSettingsOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation and visual settings"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-slate-border bg-obsidian-base p-6 sm:p-8"
            >
              <nav aria-label="Site sections" className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : item.href === '/work'
                        ? pathname === '/work'
                        : false;
                  return (
                    <Link
                      key={item.num}
                      href={item.href}
                      onClick={() => {
                        soundEngine.playClick();
                        setSettingsOpen(false);
                      }}
                      className="group flex items-baseline gap-4 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-surface"
                    >
                      <span className="font-mono text-xs text-gold">{item.num}</span>
                      <span
                        className={`font-display text-2xl font-semibold tracking-tight transition-colors ${
                          active
                            ? 'text-gold'
                            : 'text-crisp group-hover:text-pure'
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </nav>

              <div className="my-6 h-px w-full bg-slate-border" />

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-muted">
                    Audio
                  </span>
                  <div role="group" aria-label="Audio" className="flex gap-1.5">
                    {(
                      [
                        { value: false, label: 'Off' },
                        { value: true, label: 'On' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        aria-pressed={audioEnabled === opt.value}
                        onClick={() => {
                          if (audioEnabled !== opt.value) {
                            toggleAudio();
                          }
                        }}
                        className={`min-h-10 rounded-md border px-3 font-mono text-xs transition-colors ${
                          audioEnabled === opt.value
                            ? 'border-gold bg-gold font-semibold text-obsidian'
                            : 'border-slate-border bg-slate-surface text-crisp hover:border-gold/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-muted">
                    3D Graphics
                  </span>
                  <div role="group" aria-label="3D Graphics" className="flex gap-1.5">
                    {QUALITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setGraphicsQuality(opt.value);
                        }}
                        className={`min-h-10 rounded-md border px-3 font-mono text-xs transition-colors ${
                          graphicsQuality === opt.value
                            ? 'border-gold bg-gold text-obsidian font-semibold'
                            : 'border-slate-border bg-slate-surface text-crisp hover:border-gold/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-muted">
                    Motion
                  </span>
                  <div role="group" aria-label="Motion" className="flex gap-1.5">
                    {MOTION_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setMotionMode(opt.value);
                        }}
                        className={`min-h-10 rounded-md border px-3 font-mono text-xs transition-colors ${
                          motionMode === opt.value
                            ? 'border-gold bg-gold text-obsidian font-semibold'
                            : 'border-slate-border bg-slate-surface text-crisp hover:border-gold/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      replayIntro();
                      if (pathname !== '/') {
                        router.push('/');
                      }
                    }}
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-border bg-slate-surface px-4 font-mono text-xs uppercase tracking-[0.16em] text-crisp transition-colors hover:border-gold hover:text-gold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Replay Intro
                  </button>

                  <Link
                    href="/admin"
                    onClick={() => setSettingsOpen(false)}
                    className="font-mono text-xs uppercase tracking-[0.16em] text-slate-muted transition-colors hover:text-gold"
                  >
                    Admin Studio
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
