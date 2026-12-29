'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { BrandMark } from '@/components/brand/BrandMark';
import { soundEngine } from '@/lib/audio/synth';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import type { SiteSettingsDTO } from '@/lib/types';

interface HeroSectionProps {
  readonly settings: SiteSettingsDTO;
}

function KineticLine({
  text,
  reducedMotion,
  className = '',
}: {
  readonly text: string;
  readonly reducedMotion: boolean;
  readonly className?: string;
}) {
  const words = text.split(' ').filter(Boolean);
  return (
    <span className={`flex flex-wrap gap-x-[0.28em] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          whileHover={reducedMotion ? undefined : { y: -6, skewX: -4 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className={`inline-block transition-colors duration-200 hover:text-gold ${
            word === '&' ? 'font-normal italic text-gold' : ''
          }`}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

export function HeroSection({ settings }: HeroSectionProps) {
  const store = useOptionalPortfolioStore();
  const reducedMotion = store?.effectiveReducedMotion ?? false;

  return (
    <section
      id="top"
      className="relative mx-auto flex min-h-[92vh] w-full max-w-7xl flex-col justify-between px-6 pt-28 pb-16 sm:px-10 lg:px-14"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-border/70 pb-5">
        <div className="flex items-center gap-3">
          <BrandMark className="h-6 w-6 text-gold" />
          <span className="font-mono text-xs uppercase tracking-[0.24em] text-crisp">
            {settings.displayName}
          </span>
        </div>

        {settings.availabilityEnabled ? (
          <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-border bg-obsidian-base/80 px-4 py-1.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-gold"
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-crisp">
              {settings.availabilityText}
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-12 sm:my-16">
        <h1 className="font-display text-[clamp(2.15rem,8.4vw,7.4rem)] font-bold leading-[0.95] tracking-[-0.035em] text-pure">
          <KineticLine text={settings.heroLine1} reducedMotion={reducedMotion} />
          <KineticLine
            text={settings.heroLine2}
            reducedMotion={reducedMotion}
            className="sm:pl-[12%] lg:pl-[18%]"
          />
          <KineticLine
            text={settings.heroLine3}
            reducedMotion={reducedMotion}
            className="sm:pl-[6%] lg:pl-[10%]"
          />
        </h1>
      </div>

      <div className="grid grid-cols-1 items-end gap-10 border-t border-slate-border/70 pt-8 md:grid-cols-12">
        <div className="flex flex-wrap items-center gap-4 md:col-span-5">
          <a
            href="#contact"
            onClick={() => soundEngine.playClick()}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-gold px-7 font-sans text-sm font-semibold text-obsidian transition-colors hover:bg-gold-bright"
          >
            Start a Project
          </a>
          <Link
            href="/work"
            onClick={() => soundEngine.playClick()}
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-border bg-obsidian-base/80 px-6 font-mono text-xs uppercase tracking-[0.18em] text-crisp transition-colors hover:border-gold hover:text-gold"
          >
            Explore Archive
          </Link>
        </div>

        <div className="space-y-3 md:col-span-7 md:pl-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold">
            Hi, I&apos;m {settings.displayName}.
          </p>
          <p className="max-w-2xl text-base leading-relaxed text-crisp/90 sm:text-lg">
            {settings.aboutBio}
          </p>
        </div>
      </div>
    </section>
  );
}
