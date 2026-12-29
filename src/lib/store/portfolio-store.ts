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

interface PortfolioStoreValue {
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

function detectInitialQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'high';
  const saved = window.localStorage.getItem(STORAGE_QUALITY_KEY);
  if (saved === 'high' || saved === 'balanced' || saved === 'off') {
    return saved;
  }
  const isSmallOrTouch =
    window.innerWidth < 768 ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  return isSmallOrTouch ? 'balanced' : 'high';
}

function detectInitialMotion(): MotionMode {
  if (typeof window === 'undefined') return 'auto';
  const saved = window.localStorage.getItem(STORAGE_MOTION_KEY);
  return saved === 'reduced' ? 'reduced' : 'auto';
}

export function PortfolioProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const [portalEntered, setPortalEntered] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem(SESSION_PORTAL_KEY) === '1';
  });
  const [portalTransitioning, setPortalTransitioning] = useState(false);
  const [logoHovered, setLogoHovered] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [graphicsQuality, setGraphicsQualityState] = useState<GraphicsQuality>(
    () => detectInitialQuality()
  );
  const [motionMode, setMotionModeState] = useState<MotionMode>(() =>
    detectInitialMotion()
  );
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [hoveredProject, setHoveredProject] = useState<ProjectDTO | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(SESSION_PORTAL_KEY, '1');
    }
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
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_PORTAL_KEY);
      try {
        window.scrollTo({ top: 0, behavior: 'auto' });
      } catch {
        // Non-browser test environments
      }
    }
  }, []);

  const toggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) soundEngine.playClick();
      return next;
    });
  }, []);

  const setGraphicsQuality = useCallback((quality: GraphicsQuality) => {
    setGraphicsQualityState(quality);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_QUALITY_KEY, quality);
    }
  }, []);

  const setMotionMode = useCallback((mode: MotionMode) => {
    setMotionModeState(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_MOTION_KEY, mode);
    }
  }, []);

  const shouldShowIntro = useCallback(
    (pathname: string) => shouldShowIntroForPath(pathname, portalEntered),
    [portalEntered]
  );

  const value = useMemo<PortfolioStoreValue>(
    () => ({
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

export function usePortfolioStore(): PortfolioStoreValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolioStore must be used within PortfolioProvider');
  }
  return ctx;
}
