'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { BrandMark } from '@/components/brand/BrandMark';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import type { CapabilityDTO } from '@/lib/types';

interface CapabilitiesSectionProps {
  readonly capabilities: readonly CapabilityDTO[];
}

const CARD_TONES = [
  'bg-slate-surface border-gold/45 text-pure',
  'bg-obsidian-base border-slate-border text-crisp',
  'bg-obsidian-base border-gold/30 text-pure',
  'bg-obsidian border-slate-border text-crisp',
] as const;

const CARD_TILTS = [-2.5, 1.5, -1.8, 2.2] as const;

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
  const trackX = useTransform(scrollYProgress, [0.1, 0.9], [28, -28]);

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
        <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.98] tracking-tight text-pure sm:text-6xl">
          END-TO-END, OR ANYWHERE IN BETWEEN.
        </h2>
        <p className="mt-4 text-sm text-slate-muted sm:text-base">
          Flexible scope for product teams and freelance collaborations across web, mobile, games, and generative AI.
        </p>
      </div>

      <motion.div
        style={enableDynamicDeck ? { x: trackX } : undefined}
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {capabilities.map((cap, idx) => {
          const tone = CARD_TONES[idx % CARD_TONES.length];
          const tilt = enableDynamicDeck
            ? (CARD_TILTS[idx % CARD_TILTS.length] ?? 0)
            : 0;

          return (
            <motion.article
              key={cap.id}
              initial={false}
              whileHover={enableDynamicDeck ? { rotate: 0, y: -8 } : undefined}
              style={{ rotate: tilt }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className={`flex min-h-[370px] flex-col justify-between rounded-2xl border p-6 transition-colors hover:border-gold ${tone}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium tracking-[0.16em] text-gold">
                  {cap.indexLabel}
                </span>
                <BrandMark className="h-4 w-4 text-gold/80" />
              </div>

              <div className="my-8 flex flex-col items-center text-center">
                <span className="rounded-full border border-slate-border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-muted">
                  Capability
                </span>
                <h3 className="mt-5 font-display text-2xl font-extrabold uppercase leading-tight tracking-tight text-pure">
                  {cap.title}
                </h3>
              </div>

              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-slate-muted">
                  {cap.description}
                </p>
                {cap.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-border/70 pt-3">
                    {cap.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-slate-border bg-obsidian/70 px-2 py-0.5 font-mono text-[10px] text-crisp"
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
