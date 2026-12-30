'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { BrandMark } from '@/components/brand/BrandMark';
import { soundEngine } from '@/lib/audio/synth';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import type { CapabilityDTO } from '@/lib/types';

interface CapabilitiesSectionProps {
  readonly capabilities: readonly CapabilityDTO[];
}

interface CardStyle {
  readonly surface: string;
  readonly indexPill: string;
  readonly markColor: string;
  readonly categoryPill: string;
  readonly titleColor: string;
  readonly bodyColor: string;
  readonly divider: string;
  readonly tag: string;
}

// 1:1 capability.mp4 DOCK9 tonal rhythm with WCAG AA >= 5.5:1 contrast across all 4 cards
const CARD_STYLES: readonly CardStyle[] = [
  {
    surface: 'bg-[#E2E4E6] border-white/50 text-[#0B0D10]',
    indexPill: 'bg-[#0B0D10]/10 text-[#0B0D10]/85',
    markColor: 'text-[#0B0D10]',
    categoryPill: 'border-[#0B0D10]/40 text-[#0B0D10]/85',
    titleColor: 'text-[#0B0D10]',
    bodyColor: 'text-[#0B0D10]/80',
    divider: 'border-[#0B0D10]/15',
    tag: 'border-[#0B0D10]/25 bg-[#0B0D10]/5 text-[#0B0D10]',
  },
  {
    surface: 'bg-[#536572] border-white/20 text-pure',
    indexPill: 'bg-black/20 text-pure',
    markColor: 'text-pure',
    categoryPill: 'border-white/50 text-pure',
    titleColor: 'text-pure',
    bodyColor: 'text-pure/92',
    divider: 'border-white/25',
    tag: 'border-white/30 bg-black/15 text-pure',
  },
  {
    surface: 'bg-[#36424B] border-white/15 text-pure',
    indexPill: 'bg-white/12 text-pure',
    markColor: 'text-pure',
    categoryPill: 'border-white/40 text-pure/90',
    titleColor: 'text-pure',
    bodyColor: 'text-crisp/90',
    divider: 'border-white/15',
    tag: 'border-white/25 bg-black/20 text-crisp',
  },
  {
    surface: 'bg-[#050608] border-white/22 text-pure',
    indexPill: 'bg-white/10 text-crisp',
    markColor: 'text-pure',
    categoryPill: 'border-white/35 text-crisp',
    titleColor: 'text-pure',
    bodyColor: 'text-crisp/85',
    divider: 'border-white/15',
    tag: 'border-white/20 bg-white/5 text-crisp',
  },
];

const CARD_BASE_ROTATIONS = [-4.2, 2.8, -2.2, 3.6] as const;
const CARD_END_ROTATIONS = [-1.4, -3.4, 2.4, -2.8] as const;
const CARD_Y_PEAKS = [24, -16, 20, -14] as const;

interface ScrollDeckCardProps {
  readonly cap: CapabilityDTO;
  readonly idx: number;
  readonly progress: MotionValue<number>;
}

function ScrollDeckCard({ cap, idx, progress }: ScrollDeckCardProps) {
  const style = CARD_STYLES[idx % CARD_STYLES.length];
  const baseRot = CARD_BASE_ROTATIONS[idx % CARD_BASE_ROTATIONS.length] ?? 0;
  const endRot = CARD_END_ROTATIONS[idx % CARD_END_ROTATIONS.length] ?? 0;
  const peakY = CARD_Y_PEAKS[idx % CARD_Y_PEAKS.length] ?? 0;

  const rotate = useTransform(progress, [0.1, 0.92], [baseRot, endRot]);
  const y = useTransform(
    progress,
    [0.08, 0.5, 0.92],
    [peakY + 26, -peakY * 0.45, peakY + 14]
  );

  return (
    /* Outer wrapper owns scroll-driven rotate/y so inner article hover never fights scroll y */
    <motion.div style={{ rotate, y }} className="relative shrink-0 hover:z-20">
      <motion.article
        whileHover={{ y: -16, scale: 1.03 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className={`flex h-[min(470px,68vh)] w-[350px] flex-col justify-between rounded-[22px] border p-7 shadow-[0_28px_70px_rgba(0,0,0,0.62)] lg:w-[375px] ${style.surface}`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] ${style.indexPill}`}
          >
            {cap.indexLabel}
          </span>
          <BrandMark className={`h-4 w-4 ${style.markColor}`} />
        </div>

        <div className="my-4 flex flex-col items-center text-center">
          <span
            className={`rounded-full border px-4 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.22em] ${style.categoryPill}`}
          >
            Capabilities
          </span>
          <h3
            className={`mt-4 font-display text-3xl font-extrabold uppercase leading-[1.02] tracking-tight ${style.titleColor}`}
          >
            {cap.title}
          </h3>
        </div>

        <div className="space-y-3 text-center">
          <p className={`text-sm leading-relaxed ${style.bodyColor}`}>
            {cap.description}
          </p>
          {cap.tags.length > 0 ? (
            <div className={`flex flex-wrap justify-center gap-1.5 border-t pt-3 ${style.divider}`}>
              {cap.tags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${style.tag}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </motion.article>
    </motion.div>
  );
}

/**
 * Dedicated desktop sticky runway component so useScroll mounts cleanly
 * against the real 340vh target and runs zero scroll listeners on mobile/reduced-motion.
 */
function DesktopCapabilitiesScroll({
  capabilities,
}: {
  readonly capabilities: readonly CapabilityDTO[];
}) {
  const runwayRef = useRef<HTMLElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState<{ startX: number; endX: number }>({
    startX: 1320,
    endX: -1720,
  });

  useEffect(() => {
    const measure = () => {
      const vw = window.innerWidth;
      const deckWidth = deckRef.current?.scrollWidth ?? capabilities.length * 400;
      setTravel({
        startX: Math.round(vw + 48),
        endX: -Math.round(deckWidth + 120),
      });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [capabilities.length]);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // 1:1 capability.mp4 choreography:
  // 1) Centered header greets viewer cleanly, glides upward & fades out (disabling clicks once hidden)
  const headerY = useTransform(scrollYProgress, [0.02, 0.28], [0, -230]);
  const headerOpacity = useTransform(scrollYProgress, [0.06, 0.26], [1, 0]);
  const headerPointerEvents = useTransform(scrollYProgress, (v) =>
    v > 0.24 ? 'none' : 'auto'
  );
  // 2) Exact pixel-interpolated horizontal glide from right edge across screen and off left edge
  const deckX = useTransform(
    scrollYProgress,
    [0.04, 0.96],
    [travel.startX, travel.endX]
  );

  return (
    <section
      id="capabilities"
      ref={runwayRef}
      className="relative h-[340vh] w-full bg-black/75"
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
        <motion.div
          style={{
            y: headerY,
            opacity: headerOpacity,
            pointerEvents: headerPointerEvents,
          }}
          className="absolute inset-x-0 top-1/2 z-10 mx-auto max-w-4xl -translate-y-1/2 px-6 text-center"
        >
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold">
            Capabilities
          </p>
          <h2 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-pure lg:text-7xl">
            END-TO-END, OR ANYWHERE IN BETWEEN.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm text-crisp/80 sm:text-base">
            Flexible scope for product teams and freelance collaborations across web, mobile, games, and generative AI.
          </p>
          <div className="mt-8">
            <a
              href="#contact"
              onClick={() => soundEngine.playClick()}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gold px-7 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-obsidian transition-colors hover:bg-gold-bright"
            >
              <span>Learn More</span>
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-obsidian" />
            </a>
          </div>
        </motion.div>

        <motion.div
          ref={deckRef}
          data-testid="capabilities-deck"
          style={{ x: deckX }}
          className="relative z-20 flex w-max items-center gap-5 px-6 will-change-transform lg:gap-7"
        >
          {capabilities.map((cap, idx) => (
            <ScrollDeckCard
              key={cap.id}
              cap={cap}
              idx={idx}
              progress={scrollYProgress}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export function CapabilitiesSection({ capabilities }: CapabilitiesSectionProps) {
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

  if (isDesktop && !effectiveReducedMotion && capabilities.length > 0) {
    return <DesktopCapabilitiesScroll capabilities={capabilities} />;
  }

  return (
    <section
      id="capabilities"
      className="relative mx-auto w-full max-w-7xl overflow-x-clip px-6 py-24 sm:px-10 lg:px-14"
    >
      <div className="mx-auto mb-14 max-w-3xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold">
          Capabilities
        </p>
        <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-pure sm:text-6xl">
          END-TO-END, OR ANYWHERE IN BETWEEN.
        </h2>
        <p className="mt-4 text-sm text-crisp/75 sm:text-base">
          Flexible scope for product teams and freelance collaborations across web, mobile, games, and generative AI.
        </p>
        <div className="mt-7">
          <a
            href="#contact"
            onClick={() => soundEngine.playClick()}
            className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-gold px-6 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-obsidian transition-colors hover:bg-gold-bright"
          >
            <span>Learn More</span>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-obsidian" />
          </a>
        </div>
      </div>

      <div
        data-testid="capabilities-deck"
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {capabilities.map((cap, idx) => {
          const style = CARD_STYLES[idx % CARD_STYLES.length];
          return (
            <article
              key={cap.id}
              className={`flex min-h-[410px] flex-col justify-between rounded-[22px] border p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] ${style.surface}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] ${style.indexPill}`}
                >
                  {cap.indexLabel}
                </span>
                <BrandMark className={`h-4 w-4 ${style.markColor}`} />
              </div>

              <div className="my-6 flex flex-col items-center text-center">
                <span
                  className={`rounded-full border px-4 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.22em] ${style.categoryPill}`}
                >
                  Capabilities
                </span>
                <h3
                  className={`mt-5 font-display text-2xl font-extrabold uppercase leading-[1.04] tracking-tight ${style.titleColor}`}
                >
                  {cap.title}
                </h3>
              </div>

              <div className="space-y-3.5 text-center">
                <p className={`text-sm leading-relaxed ${style.bodyColor}`}>
                  {cap.description}
                </p>
                {cap.tags.length > 0 ? (
                  <div className={`flex flex-wrap justify-center gap-1.5 border-t pt-3 ${style.divider}`}>
                    {cap.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${style.tag}`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
