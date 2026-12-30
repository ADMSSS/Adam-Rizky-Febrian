'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/brand/BrandMark';
import { soundEngine } from '@/lib/audio/synth';
import {
  BLACK_HOLE_MAX_PULL,
  BLACK_HOLE_RADIUS,
  computeBlackHoleCharPull,
} from '@/lib/physics/black-hole-text';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import type { SiteSettingsDTO } from '@/lib/types';

interface HeroSectionProps {
  readonly settings: SiteSettingsDTO;
}

interface CharPhysicsNode {
  el: HTMLSpanElement | null;
  baseX: number;
  baseY: number;
  curX: number;
  curY: number;
  curRot: number;
  curScale: number;
  curIntensity: number;
  isAccent: boolean;
}

interface SplitWord {
  readonly word: string;
  readonly isAccent: boolean;
  readonly chars: readonly { readonly char: string; readonly globalIdx: number }[];
}

interface SplitLine {
  readonly className: string;
  readonly words: readonly SplitWord[];
}

export function HeroSection({ settings }: HeroSectionProps) {
  const store = useOptionalPortfolioStore();
  const reducedMotion = store?.effectiveReducedMotion ?? false;

  const sectionRef = useRef<HTMLElement>(null);
  const holeElRef = useRef<HTMLDivElement>(null);
  const holeHaloRef = useRef<HTMLDivElement>(null);
  const charNodesRef = useRef<CharPhysicsNode[]>([]);
  const engineActiveRef = useRef(false);
  const rafIdRef = useRef(0);
  const lastTimeRef = useRef(0);

  const pointerStateRef = useRef({
    active: false,
    overControl: false,
    lastClientX: -500,
    lastClientY: -500,
    targetX: -500,
    targetY: -500,
    curX: -500,
    curY: -500,
    curScale: 0.45,
  });

  const [cursorHidden, setCursorHidden] = useState(false);

  const fullHeadline = useMemo(
    () =>
      [settings.heroLine1, settings.heroLine2, settings.heroLine3]
        .filter(Boolean)
        .join(' '),
    [settings.heroLine1, settings.heroLine2, settings.heroLine3]
  );

  // Split all 3 visual headline lines into word-grouped character spans (sr-only holds clean accessible heading)
  const { lines, totalChars } = useMemo(() => {
    const rawLines = [
      { text: settings.heroLine1, className: '' },
      { text: settings.heroLine2, className: 'sm:pl-[12%] lg:pl-[18%]' },
      { text: settings.heroLine3, className: 'sm:pl-[6%] lg:pl-[10%]' },
    ];
    let cursor = 0;
    const built: SplitLine[] = rawLines.map((line) => {
      const words = line.text
        .split(' ')
        .filter(Boolean)
        .map((word) => {
          const isAccent = word === '&';
          const chars = Array.from(word).map((char) => ({
            char,
            globalIdx: cursor++,
          }));
          return { word, isAccent, chars };
        });
      return { className: line.className, words };
    });
    return { lines: built, totalChars: cursor };
  }, [settings.heroLine1, settings.heroLine2, settings.heroLine3]);

  const resetVisualState = useCallback(() => {
    const nodes = charNodesRef.current;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (!node) continue;
      node.curX = 0;
      node.curY = 0;
      node.curRot = 0;
      node.curScale = 1;
      node.curIntensity = 0;
      if (node.el) {
        node.el.style.transform = '';
        node.el.style.textShadow = '';
        node.el.style.color = '';
        node.el.style.willChange = '';
      }
    }
    if (holeElRef.current) {
      holeElRef.current.style.opacity = '0';
      holeElRef.current.style.transform = 'translate3d(-500px, -500px, 0)';
    }
    pointerStateRef.current.active = false;
    pointerStateRef.current.overControl = false;
    pointerStateRef.current.curScale = 0.45;
  }, []);

  const measureCharCenters = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;
    const secRect = section.getBoundingClientRect();
    const nodes = charNodesRef.current;

    for (let i = 0; i < totalChars; i++) {
      const node = nodes[i];
      if (!node || !node.el) continue;
      const rect = node.el.getBoundingClientRect();
      node.baseX = rect.left - secRect.left + rect.width / 2 - node.curX;
      node.baseY = rect.top - secRect.top + rect.height / 2 - node.curY;
    }
  }, [totalChars]);

  const tickRef = useRef<((now: number) => void) | null>(null);

  const ensureLoopRunning = useCallback(() => {
    if (!engineActiveRef.current || rafIdRef.current !== 0 || !tickRef.current) return;
    lastTimeRef.current = performance.now();
    rafIdRef.current = window.requestAnimationFrame(tickRef.current);
  }, []);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      engineActiveRef.current = false;
      resetVisualState();
      return;
    }

    const hasFinePointer =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(any-pointer: fine)').matches
        : true;
    if (!hasFinePointer) {
      engineActiveRef.current = false;
      resetVisualState();
      return;
    }

    engineActiveRef.current = true;
    let cancelled = false;
    measureCharCenters();

    const onResize = () => measureCharCenters();
    const onScroll = () => {
      const ptr = pointerStateRef.current;
      if (!ptr.active) return;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const inside =
        ptr.lastClientX >= rect.left &&
        ptr.lastClientX <= rect.right &&
        ptr.lastClientY >= rect.top &&
        ptr.lastClientY <= rect.bottom;
      if (!inside) {
        ptr.active = false;
        ptr.overControl = false;
        setCursorHidden(false);
        ensureLoopRunning();
        return;
      }
      ptr.targetX = ptr.lastClientX - rect.left;
      ptr.targetY = ptr.lastClientY - rect.top;
      ensureLoopRunning();
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measureCharCenters();
      });
    }

    const tick = (now: number) => {
      rafIdRef.current = 0;
      if (cancelled || !engineActiveRef.current) return;

      const dt = Math.min(Math.max((now - lastTimeRef.current) / 1000, 0.001), 0.05);
      lastTimeRef.current = now;

      const ptr = pointerStateRef.current;
      const holeEl = holeElRef.current;
      const holeHalo = holeHaloRef.current;
      const nodes = charNodesRef.current;

      const holeLerp = 1 - Math.exp(-18 * dt);
      ptr.curX += (ptr.targetX - ptr.curX) * holeLerp;
      ptr.curY += (ptr.targetY - ptr.curY) * holeLerp;

      const pullActive = ptr.active && !ptr.overControl;
      let maxCharIntensity = 0;
      let anyCharMoving = false;
      const springLerp = 1 - Math.exp(-11 * dt);

      for (let i = 0; i < totalChars; i++) {
        const node = nodes[i];
        if (!node || !node.el) continue;

        let targetX = 0;
        let targetY = 0;
        let targetRot = 0;
        let targetScale = 1;
        let targetIntensity = 0;

        if (pullActive) {
          const pull = computeBlackHoleCharPull({
            charX: node.baseX,
            charY: node.baseY,
            holeX: ptr.curX,
            holeY: ptr.curY,
            radius: BLACK_HOLE_RADIUS,
            maxPull: BLACK_HOLE_MAX_PULL,
          });
          targetX = pull.tx;
          targetY = pull.ty;
          targetRot = pull.rotate;
          targetScale = pull.scale;
          targetIntensity = pull.intensity;
          if (targetIntensity > maxCharIntensity) {
            maxCharIntensity = targetIntensity;
          }
        }

        node.curX += (targetX - node.curX) * springLerp;
        node.curY += (targetY - node.curY) * springLerp;
        node.curRot += (targetRot - node.curRot) * springLerp;
        node.curScale += (targetScale - node.curScale) * springLerp;
        node.curIntensity += (targetIntensity - node.curIntensity) * springLerp;

        const nearRest =
          Math.abs(node.curX) < 0.08 &&
          Math.abs(node.curY) < 0.08 &&
          Math.abs(node.curRot) < 0.08 &&
          Math.abs(node.curScale - 1) < 0.002 &&
          node.curIntensity < 0.01;

        if (nearRest) {
          if (node.el.style.transform !== '') {
            node.el.style.transform = '';
            node.el.style.textShadow = '';
            node.el.style.color = '';
            node.el.style.willChange = '';
          }
        } else {
          anyCharMoving = true;
          if (node.el.style.willChange !== 'transform') {
            node.el.style.willChange = 'transform';
          }
          node.el.style.transform = `translate3d(${node.curX.toFixed(2)}px, ${node.curY.toFixed(2)}px, 0) rotate(${node.curRot.toFixed(2)}deg) scale(${node.curScale.toFixed(3)})`;
          const glow = node.curIntensity;
          if (glow > 0.05) {
            node.el.style.color = node.isAccent ? '#FFE599' : '#FFF4D4';
            node.el.style.textShadow = `0 0 ${(18 * glow).toFixed(1)}px rgba(255, 206, 115, ${(0.78 * glow).toFixed(2)}), 0 0 ${(36 * glow).toFixed(1)}px rgba(212, 175, 55, ${(0.45 * glow).toFixed(2)})`;
          } else {
            node.el.style.color = '';
            node.el.style.textShadow = '';
          }
        }
      }

      const desiredScale = pullActive ? 1 + maxCharIntensity * 0.2 : 0.45;
      ptr.curScale += (desiredScale - ptr.curScale) * (1 - Math.exp(-12 * dt));
      const holeSettled =
        !pullActive && Math.abs(ptr.curScale - desiredScale) < 0.01;

      if (holeEl) {
        holeEl.style.opacity = pullActive ? '1' : '0';
        holeEl.style.transform = `translate3d(${ptr.curX.toFixed(1)}px, ${ptr.curY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${ptr.curScale.toFixed(3)})`;
      }
      if (holeHalo) {
        holeHalo.style.opacity = (0.72 + maxCharIntensity * 0.28).toFixed(2);
      }

      // Stop rAF automatically once pointer leaves and all letters + hole settle (0% idle CPU!)
      if (pullActive || anyCharMoving || !holeSettled) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };

    tickRef.current = tick;

    return () => {
      cancelled = true;
      engineActiveRef.current = false;
      tickRef.current = null;
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      resetVisualState();
    };
  }, [reducedMotion, totalChars, measureCharCenters, resetVisualState, ensureLoopRunning]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!engineActiveRef.current || reducedMotion || e.pointerType !== 'mouse') {
      return;
    }
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ptr = pointerStateRef.current;

    if (!ptr.active) {
      ptr.curX = x;
      ptr.curY = y;
      measureCharCenters();
    }
    ptr.active = true;
    ptr.lastClientX = e.clientX;
    ptr.lastClientY = e.clientY;
    ptr.targetX = x;
    ptr.targetY = y;

    const targetEl = e.target as HTMLElement | null;
    const overInteractive = Boolean(targetEl?.closest('a, button'));
    ptr.overControl = overInteractive;
    const nextHidden = !overInteractive;
    if (nextHidden !== cursorHidden) {
      setCursorHidden(nextHidden);
    }

    ensureLoopRunning();
  };

  const handlePointerLeave = () => {
    pointerStateRef.current.active = false;
    pointerStateRef.current.overControl = false;
    if (cursorHidden) {
      setCursorHidden(false);
    }
    ensureLoopRunning();
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative mx-auto flex min-h-[92vh] w-full max-w-7xl flex-col justify-between px-6 pt-28 pb-16 sm:px-10 lg:px-14 ${
        cursorHidden && !reducedMotion ? 'cursor-none' : ''
      }`}
    >
      {/* Visible Gargantua-style Luminous Black Hole Cursor (high-visibility gold-white accretion ring against dark space) */}
      <div
        ref={holeElRef}
        data-testid="hero-black-hole-cursor"
        aria-hidden="true"
        style={{ opacity: 0, transform: 'translate3d(-500px, -500px, 0)' }}
        className="pointer-events-none absolute top-0 left-0 z-30 h-28 w-28 transition-opacity duration-200 will-change-transform"
      >
        {/* Soft luminous gravitational lensing corona so it stands out clearly against dark space */}
        <div
          ref={holeHaloRef}
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 240, 198, 0.56) 18%, rgba(232, 180, 82, 0.3) 44%, rgba(197, 160, 89, 0.08) 68%, transparent 80%)',
          }}
        />
        {/* Tilted swirling accretion disk plasma ring (centered cleanly via Tailwind v4 translate) */}
        <div
          className={`${reducedMotion ? '' : 'black-hole-disk '}absolute top-1/2 left-1/2 h-16 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full`}
          style={{
            background:
              'conic-gradient(from 0deg, rgba(255,252,240,0.96), rgba(240,185,84,0.88), rgba(145,105,40,0.2), rgba(255,244,214,0.94), rgba(224,160,64,0.68), rgba(255,252,240,0.96))',
            WebkitMaskImage:
              'radial-gradient(circle, transparent 42%, black 52%, black 68%, transparent 82%)',
            maskImage:
              'radial-gradient(circle, transparent 42%, black 52%, black 68%, transparent 82%)',
            filter: 'blur(0.6px)',
          }}
        />
        {/* Crisp outer photon-ring swirl */}
        <div
          className={`${reducedMotion ? '' : 'black-hole-ring '}absolute top-1/2 left-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFE8B3]/90`}
          style={{
            boxShadow:
              '0 0 18px rgba(255, 214, 128, 0.88), 0 0 36px rgba(224, 168, 68, 0.48), inset 0 0 12px rgba(255, 240, 200, 0.72)',
          }}
        />
        {/* Pitch-black Event Horizon singularity core */}
        <div
          className="absolute top-1/2 left-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black ring-2 ring-[#FFF5D6]/95"
          style={{
            boxShadow: '0 0 14px rgba(255, 236, 184, 0.92)',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-border/70 pb-5">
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

      <div className="relative z-10 my-12 select-none sm:my-16">
        <h1 className="font-display text-[clamp(2.15rem,8.4vw,7.4rem)] font-bold leading-[0.95] tracking-[-0.035em] text-pure">
          <span className="sr-only">{fullHeadline}</span>
          <span aria-hidden="true" className="block">
            {lines.map((line, lIdx) => (
              <span
                key={`hero-line-${lIdx}`}
                className={`flex flex-wrap gap-x-[0.28em] ${line.className}`}
              >
                {line.words.map((wordObj, wIdx) => (
                  <span
                    key={`${wordObj.word}-${wIdx}`}
                    className={`inline-flex whitespace-nowrap ${
                      wordObj.isAccent ? 'font-normal italic text-gold' : ''
                    }`}
                  >
                    {wordObj.chars.map(({ char, globalIdx }) => (
                      <span
                        key={globalIdx}
                        ref={(el) => {
                          if (!charNodesRef.current[globalIdx]) {
                            charNodesRef.current[globalIdx] = {
                              el,
                              baseX: 0,
                              baseY: 0,
                              curX: 0,
                              curY: 0,
                              curRot: 0,
                              curScale: 1,
                              curIntensity: 0,
                              isAccent: wordObj.isAccent,
                            };
                          } else {
                            charNodesRef.current[globalIdx].el = el;
                            charNodesRef.current[globalIdx].isAccent = wordObj.isAccent;
                          }
                        }}
                        className="inline-block"
                      >
                        {char}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            ))}
          </span>
        </h1>
      </div>

      <div className="relative z-10 grid grid-cols-1 items-end gap-10 border-t border-slate-border/70 pt-8 md:grid-cols-12">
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
