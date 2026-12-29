'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Maximize2 } from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';
import { soundEngine } from '@/lib/audio/synth';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import type { SiteSettingsDTO } from '@/lib/types';

interface ShowreelSectionProps {
  readonly settings: SiteSettingsDTO;
}

const REEL_DISCIPLINES = [
  'WEB ENGINEERING',
  'NATIVE ANDROID',
  '3D & GAME DEV',
  'APPLIED AI DESIGN',
] as const;

export function ShowreelSection({ settings }: ShowreelSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const store = useOptionalPortfolioStore();
  const reducedMotion = store?.effectiveReducedMotion ?? false;
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const hasVideo = settings.showreelUrl.trim().length > 0;

  useEffect(() => {
    if (!hasVideo) return;
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible && !reducedMotion && !userPaused) {
          void video.play().then(() => setPlaying(true)).catch(() => {});
        } else {
          video.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [hasVideo, reducedMotion, userPaused]);

  const togglePlay = () => {
    const video = videoRef.current;
    soundEngine.playClick();
    if (!video) return;
    if (video.paused) {
      setUserPaused(false);
      void video.play().catch(() => {});
      setPlaying(true);
    } else {
      setUserPaused(true);
      video.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    soundEngine.playClick();
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const handleSeek = (nextTime: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = nextTime;
    setProgress(nextTime);
  };

  const requestFullscreen = () => {
    const video = videoRef.current;
    soundEngine.playClick();
    if (video?.requestFullscreen) {
      void video.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section
      aria-label="Showreel preview"
      className="mx-auto w-full max-w-7xl px-6 py-12 sm:px-10 lg:px-14"
    >
      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-2xl border border-gold/30 bg-obsidian-base shadow-[0_32px_90px_rgba(0,0,0,0.65)]"
      >
        {hasVideo ? (
          <>
            <video
              ref={videoRef}
              src={settings.showreelUrl}
              poster={settings.showreelPosterUrl || undefined}
              muted={muted}
              loop
              playsInline
              preload="metadata"
              width={1920}
              height={1080}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
              className="h-full w-full object-cover"
            />

            <div className="absolute right-4 bottom-4 left-4 flex flex-col gap-2">
              {duration > 0 ? (
                <input
                  type="range"
                  aria-label="Showreel timeline"
                  min={0}
                  max={duration}
                  step={0.1}
                  value={progress}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-[#C5A059]"
                />
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-3 rounded-full border border-slate-border bg-obsidian/85 px-4 py-2 backdrop-blur-md">
                  <BrandMark className="h-4 w-4 text-gold" />
                  <span className="font-mono text-xs text-crisp">
                    Selected Reel / Web, Android, 3D &amp; AI
                  </span>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-slate-border bg-obsidian/85 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'Pause showreel' : 'Play showreel'}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-crisp transition-colors hover:bg-slate-surface hover:text-gold"
                  >
                    {playing ? (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute showreel' : 'Mute showreel'}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-crisp transition-colors hover:bg-slate-surface hover:text-gold"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={requestFullscreen}
                    aria-label="Fullscreen showreel"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-crisp transition-colors hover:bg-slate-surface hover:text-gold"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="relative flex h-full w-full flex-col justify-between overflow-hidden p-6 sm:p-12">
            {/* Subtle kinetic gold ambient spotlight */}
            <motion.div
              aria-hidden="true"
              animate={
                reducedMotion
                  ? undefined
                  : { x: ['-12%', '14%', '-12%'], opacity: [0.35, 0.58, 0.35] }
              }
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-24"
              style={{
                background:
                  'radial-gradient(ellipse 46% 52% at 50% 48%, rgba(197, 160, 89, 0.24) 0%, rgba(197, 160, 89, 0.05) 45%, rgba(5, 5, 7, 0) 76%)',
              }}
            />

            <div className="relative z-10 flex w-full items-center justify-between font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
              <span className="inline-flex items-center gap-2.5">
                <BrandMark className="h-4 w-4 text-gold" />
                <span>SHOWREEL / 2026</span>
              </span>
              <span className="text-crisp/70">MULTIDISCIPLINARY CRAFT</span>
            </div>

            <div className="relative z-10 my-auto flex flex-col items-center gap-6 text-center">
              <p className="font-display text-[clamp(2rem,5.2vw,4.5rem)] font-extrabold uppercase leading-[0.94] tracking-tight text-pure">
                CODE. SPACE.{' '}
                <span className="text-gold">MOTION.</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {REEL_DISCIPLINES.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-gold/35 bg-obsidian/80 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-crisp"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-slate-border/70 pt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-muted">
              <span>{settings.displayName}</span>
              <span className="text-gold">4 DISCIPLINES / 1 STUDIO</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
