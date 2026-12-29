'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { BrandMark } from '@/components/brand/BrandMark';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import type { CapabilityDTO } from '@/lib/types';

interface CapabilitiesSectionProps {
  readonly capabilities: readonly CapabilityDTO[];
}

interface CardStyle {
  readonly surface: string;
  readonly indexColor: string;
  readonly markColor: string;
  readonly pill: string;
  readonly titleColor: string;
  readonly bodyColor: string;
  readonly divider: string;
  readonly tag: string;
}

// High-contrast DOCK9 editorial rhythm strictly within the 4-color palette
const CARD_STYLES: readonly CardStyle[] = [
  {
    surface: 'bg-gold border-gold-bright text-obsidian',
    indexColor: 'text-obsidian/80',
    markColor: 'text-obsidian',
    pill: 'border-obsidian/25 bg-obsidian/10 text-obsidian',
    titleColor: 'text-obsidian',
    bodyColor: 'text-obsidian/80',
    divider: 'border-obsidian/20',
    tag: 'border-obsidian/25 bg-obsidian/10 text-obsidian',
  },
  {
    surface: 'bg-crisp border-pure text-obsidian',
    indexColor: 'text-obsidian/70',
    markColor: 'text-gold',
    pill: 'border-obsidian/20 bg-obsidian/5 text-obsidian/80',
    titleColor: 'text-obsidian',
    bodyColor: 'text-obsidian/75',
    divider: 'border-obsidian/15',
    tag: 'border-obsidian/20 bg-obsidian/5 text-obsidian',
  },
  {
    surface: 'bg-obsidian-base border-gold/55 text-pure',
    indexColor: 'text-gold',
    markColor: 'text-gold',
    pill: 'border-gold/35 bg-obsidian text-gold',
    titleColor: 'text-pure',
    bodyColor: 'text-crisp/80',
    divider: 'border-slate-border',
    tag: 'border-slate-border bg-obsidian text-crisp',
  },
  {
    surface: 'bg-slate-surface border-slate-border text-pure',
    indexColor: 'text-gold-bright',
    markColor: 'text-gold',
    pill: 'border-slate-border bg-obsidian/60 text-crisp/80',
    titleColor: 'text-pure',
    bodyColor: 'text-crisp/80',
    divider: 'border-slate-border',
    tag: 'border-slate-border bg-obsidian/70 text-crisp',
  },
];

const CARD_TILTS = [-3, 2, -2.2, 2.6] as const;

export function CapabilitiesSection({ capabilities }: CapabilitiesSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const store = useOptionalPortfolioStore();
  const effectiveReducedMotion = store?.effectiveReducedMotion ?? false;
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const enableDynamicDeck = !effectiveReducedMotion && isDesktop;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const trackX = useTransform(scrollYProgress, [0.08, 0.92], [32, -32]);

  return (
    <section
      id="capabilities"
      ref={sectionRef}
      className="relative mx-auto w-full max-w-7xl overflow-x-clip px-6 py-28 sm:px-10 lg:px-14"
    >
      <div className="mx-auto mb-16 max-w-3xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold">
          Capabilities
        </p>
        <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-pure sm:text-6xl">
          END-TO-END, OR ANYWHERE IN BETWEEN.
        </h2>
        <p className="mt-4 text-sm text-crisp/75 sm:text-base">
          Flexible scope for product teams and freelance collaborations across web, mobile, games, and generative AI.
        </p>
      </div>

      <motion.div
        style={enableDynamicDeck ? { x: trackX } : undefined}
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {capabilities.map((cap, idx) => {
          const style = CARD_STYLES[idx % CARD_STYLES.length];
          const tilt = enableDynamicDeck
            ? (CARD_TILTS[idx % CARD_TILTS.length] ?? 0)
            : 0;

          return (
            <motion.article
              key={cap.id}
              initial={false}
              whileHover={enableDynamicDeck ? { rotate: 0, y: -12, scale: 1.02 } : undefined}
              style={{ rotate: tilt }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className={`flex min-h-[420px] flex-col justify-between rounded-2xl border p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-colors ${style.surface}`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono text-xs font-semibold tracking-[0.18em] ${style.indexColor}`}>
                  {cap.indexLabel}
                </span>
                <BrandMark className={`h-4 w-4 ${style.markColor}`} />
              </div>

              <div className="my-8 flex flex-col items-center text-center">
                <span className={`rounded-full border px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.22em] ${style.pill}`}>
                  Discipline
                </span>
                <h3 className={`mt-5 font-display text-2xl font-extrabold uppercase leading-[1.05] tracking-tight ${style.titleColor}`}>
                  {cap.title}
                </h3>
              </div>

              <div className="space-y-4">
                <p className={`text-sm leading-relaxed ${style.bodyColor}`}>
                  {cap.description}
                </p>
                {cap.tags.length > 0 ? (
                  <div className={`flex flex-wrap gap-1.5 border-t pt-3.5 ${style.divider}`}>
                    {cap.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${style.tag}`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </motion.article>
          );
        })}
      </motion.div>
    </section>
  );
}
