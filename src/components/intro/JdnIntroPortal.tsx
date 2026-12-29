'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Github, Linkedin, Briefcase, ExternalLink } from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';
import { soundEngine } from '@/lib/audio/synth';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import type { SiteSettingsDTO } from '@/lib/types';

interface JdnIntroPortalProps {
  readonly settings: SiteSettingsDTO;
}

export function JdnIntroPortal({ settings }: JdnIntroPortalProps) {
  const pathname = usePathname() ?? '/';
  const {
    shouldShowIntro,
    enterPortal,
    logoHovered,
    setLogoHovered,
    graphicsQuality,
    effectiveReducedMotion,
  } = usePortfolioStore();
  const [localHover, setLocalHover] = useState(false);

  const visible = shouldShowIntro(pathname);
  const revealed = logoHovered || localHover;

  const socials = [
    settings.email
      ? { label: 'Email', href: `mailto:${settings.email}`, icon: Mail, external: false }
      : null,
    settings.githubUrl
      ? { label: 'GitHub', href: settings.githubUrl, icon: Github, external: true }
      : null,
    settings.linkedinUrl
      ? { label: 'LinkedIn', href: settings.linkedinUrl, icon: Linkedin, external: true }
      : null,
    settings.fiverrUrl
      ? { label: 'Fiverr', href: settings.fiverrUrl, icon: Briefcase, external: true }
      : null,
    settings.upworkUrl
      ? { label: 'Upwork', href: settings.upworkUrl, icon: ExternalLink, external: true }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="jdn-intro-portal"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: effectiveReducedMotion ? 1 : 1.04 }}
          transition={{ duration: effectiveReducedMotion ? 0.15 : 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-30 flex flex-col items-center justify-between px-6 py-8 pointer-events-none"
        >
          <div className="flex w-full max-w-6xl items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-slate-muted">
              {settings.displayName}
            </span>
            <button
              type="button"
              onClick={enterPortal}
              className="pointer-events-auto rounded-full border border-slate-border bg-obsidian-base/80 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-crisp transition-colors hover:border-gold hover:text-gold"
            >
              Skip Intro
            </button>
          </div>

          <div
            className="pointer-events-auto flex flex-col items-center"
            onMouseEnter={() => {
              setLocalHover(true);
              setLogoHovered(true);
              soundEngine.playHover();
            }}
            onMouseLeave={() => {
              setLocalHover(false);
              setLogoHovered(false);
            }}
            onFocusCapture={() => {
              setLocalHover(true);
              setLogoHovered(true);
            }}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setLocalHover(false);
                setLogoHovered(false);
              }
            }}
          >
            <button
              type="button"
              aria-label="Enter portfolio"
              onClick={enterPortal}
              onFocus={() => {
                setLocalHover(true);
                setLogoHovered(true);
              }}
              className="group relative flex h-56 w-56 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-gold"
            >
              {graphicsQuality === 'off' ? (
                <BrandMark className="h-36 w-36 text-gold transition-transform duration-300 group-hover:scale-110" />
              ) : (
                <span className="sr-only">Click 3D A monogram to enter portfolio</span>
              )}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-4 rounded-full border transition-all duration-500 ${
                  revealed
                    ? 'scale-105 border-gold/45 opacity-100'
                    : 'scale-95 border-slate-border/30 opacity-40'
                }`}
              />
            </button>

            <div className="mt-4 flex min-h-14 flex-col items-center gap-3">
              <div
                className={`flex items-center gap-3 transition-all duration-300 ${
                  revealed
                    ? 'translate-y-0 opacity-100'
                    : 'pointer-events-none translate-y-2 opacity-0'
                }`}
              >
                {socials.map(({ label, href, icon: Icon, external }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    tabIndex={revealed ? 0 : -1}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    onClick={(e) => e.stopPropagation()}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/55 bg-obsidian/95 text-pure transition-colors hover:border-gold hover:bg-gold hover:text-obsidian"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>

              <span className="font-mono text-[11px] uppercase tracking-[0.34em] text-slate-muted">
                {revealed ? 'CLICK TO ENTER' : 'HOVER OR CLICK LOGO'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-muted">
            <span>Move cursor to orbit space</span>
            <span aria-hidden="true">/</span>
            <span>Hover logo for direct links</span>
            <span aria-hidden="true">/</span>
            <span>Click A to enter</span>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
