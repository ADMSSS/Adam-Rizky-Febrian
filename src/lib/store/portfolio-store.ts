'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { soundEngine } from '@/lib/audio/synth';
import { introAudio } from '@/lib/audio/intro-audio';
import type { ProjectDTO } from '@/lib/types';

export type GraphicsQuality = 'high' | 'balanced' | 'off';
export type MotionMode = 'auto' | 'reduced';

const SESSION_PORTAL_KEY = 'portfolio_portal_entered';
const STORAGE_QUALITY_KEY = 'portfolio_graphics_quality';
const STORAGE_MOTION_KEY = 'portfolio_motion_mode';

export function shouldShowIntroForPath(
  pathname: string,
  portalEntered: boolean
): boolean {
  return pathname === '/' && !portalEntered;
}

export interface PortfolioStoreValue {
  readonly hydrated: boolean;
  readonly portalEntered: boolean;
  readonly portalTransitioning: boolean;
  readonly enterPortal: () => void;
  readonly replayIntro: () => void;
  readonly logoHovered: boolean;
  readonly setLogoHovered: (hovered: boolean) => void;
  readonly settingsOpen: boolean;
  readonly setSettingsOpen: (open: boolean) => void;
  readonly audioEnabled: boolean;
  readonly toggleAudio: () => void;
  readonly graphicsQuality: GraphicsQuality;
  readonly setGraphicsQuality: (quality: GraphicsQuality) => void;
  readonly motionMode: MotionMode;
  readonly setMotionMode: (mode: MotionMode) => void;
  readonly effectiveReducedMotion: boolean;
  readonly hoveredProject: ProjectDTO | null;
  readonly setHoveredProject: (project: ProjectDTO | null) => void;
  readonly shouldShowIntro: (pathname: string) => boolean;
}

const PortfolioContext = createContext<PortfolioStoreValue | null>(null);

function safeSessionGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Storage unavailable in restricted privacy contexts
  }
}

function safeSessionRemove(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors
  }
}

export function PortfolioProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  // Deterministic SSR-safe defaults; client storage hydrates in useEffect
  const [hydrated, setHydrated] = useState(false);
  const [portalEntered, setPortalEntered] = useState(false);
  const [portalTransitioning, setPortalTransitioning] = useState(false);
  const [logoHovered, setLogoHovered] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [graphicsQuality, setGraphicsQualityState] =
    useState<GraphicsQuality>('high');
  const [motionMode, setMotionModeState] = useState<MotionMode>('auto');
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [hoveredProject, setHoveredProject] = useState<ProjectDTO | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioEnabledRef = useRef(false);

  useEffect(() => {
    const entered = safeSessionGet(SESSION_PORTAL_KEY) === '1';
    const savedQuality = safeLocalGet(STORAGE_QUALITY_KEY);
    const savedMotion = safeLocalGet(STORAGE_MOTION_KEY);

    let nextQuality: GraphicsQuality = 'high';
    if (
      savedQuality === 'high' ||
      savedQuality === 'balanced' ||
      savedQuality === 'off'
    ) {
      nextQuality = savedQuality;
    } else {
      const isSmallOrTouch =
        window.innerWidth < 768 ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
      nextQuality = isSmallOrTouch ? 'balanced' : 'high';
    }

    const nextMotion: MotionMode =
      savedMotion === 'reduced' ? 'reduced' : 'auto';

    // Schedule hydration state updates asynchronously to avoid synchronous setState in effect warnings
    const rafId = window.requestAnimationFrame(() => {
      if (entered) setPortalEntered(true);
      setGraphicsQualityState(nextQuality);
      setMotionModeState(nextMotion);
      setHydrated(true);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setOsReducedMotion(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  const effectiveReducedMotion =
    motionMode === 'reduced' || (motionMode === 'auto' && osReducedMotion);

  const enterPortal = useCallback(() => {
    soundEngine.playPortalEnter();
    setPortalTransitioning(true);
    setPortalEntered(true);
    safeSessionSet(SESSION_PORTAL_KEY, '1');
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = setTimeout(() => {
      setPortalTransitioning(false);
      transitionTimerRef.current = null;
    }, 900);
  }, []);

  const replayIntro = useCallback(() => {
    setSettingsOpen(false);
    setHoveredProject(null);
    setPortalEntered(false);
    safeSessionRemove(SESSION_PORTAL_KEY);
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      // Non-browser test environments
    }
  }, []);

  const toggleAudio = useCallback(() => {
    const next = !audioEnabledRef.current;
    audioEnabledRef.current = next;
    setAudioEnabled(next);
    soundEngine.setEnabled(next);
    introAudio.setMuted(!next);
    if (next) {
      soundEngine.playClick();
    }
  }, []);

  const setGraphicsQuality = useCallback((quality: GraphicsQuality) => {
    setGraphicsQualityState(quality);
    safeLocalSet(STORAGE_QUALITY_KEY, quality);
  }, []);

  const setMotionMode = useCallback((mode: MotionMode) => {
    setMotionModeState(mode);
    safeLocalSet(STORAGE_MOTION_KEY, mode);
  }, []);

  const shouldShowIntro = useCallback(
    (pathname: string) => shouldShowIntroForPath(pathname, portalEntered),
    [portalEntered]
  );

  const value = useMemo<PortfolioStoreValue>(
    () => ({
      hydrated,
      portalEntered,
      portalTransitioning,
      enterPortal,
      replayIntro,
      logoHovered,
      setLogoHovered,
      settingsOpen,
      setSettingsOpen,
      audioEnabled,
      toggleAudio,
      graphicsQuality,
      setGraphicsQuality,
      motionMode,
      setMotionMode,
      effectiveReducedMotion,
      hoveredProject,
      setHoveredProject,
      shouldShowIntro,
    }),
    [
      hydrated,
      portalEntered,
      portalTransitioning,
      enterPortal,
      replayIntro,
      logoHovered,
      settingsOpen,
      audioEnabled,
      toggleAudio,
      graphicsQuality,
      setGraphicsQuality,
      motionMode,
      setMotionMode,
      effectiveReducedMotion,
      hoveredProject,
      shouldShowIntro,
    ]
  );

  return React.createElement(PortfolioContext.Provider, { value }, children);
}

export function useOptionalPortfolioStore(): PortfolioStoreValue | null {
  return useContext(PortfolioContext);
}

export function usePortfolioStore(): PortfolioStoreValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolioStore must be used within PortfolioProvider');
  }
  return ctx;
}
