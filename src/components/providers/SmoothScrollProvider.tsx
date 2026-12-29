'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { usePortfolioStore } from '@/lib/store/portfolio-store';

export function SmoothScrollProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const pathname = usePathname() ?? '/';
  const { effectiveReducedMotion, shouldShowIntro } = usePortfolioStore();
  const introActive = shouldShowIntro(pathname);

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      // Ignore in non-browser environments
    }
  }, [pathname]);

  useEffect(() => {
    if (
      effectiveReducedMotion ||
      introActive ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      typeof ResizeObserver === 'undefined'
    ) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenis.scrollTo(0, { immediate: true });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [effectiveReducedMotion, introActive, pathname]);

  return <>{children}</>;
}
