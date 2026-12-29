'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Canvas } from '@react-three/fiber';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Github, Linkedin, Briefcase, ExternalLink } from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';
import { LogoA3D } from '@/components/three/LogoA3D';
import { WebGLErrorBoundary } from '@/components/three/WebGLErrorBoundary';
import { soundEngine } from '@/lib/audio/synth';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import type { SiteSettingsDTO } from '@/lib/types';

interface JdnIntroPortalProps {
  readonly settings: SiteSettingsDTO;
}

export function JdnIntroPortal({ settings }: JdnIntroPortalProps) {
  const pathname = usePathname() ?? '/';
  const {
    hydrated,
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

  const svgLogoFallback = (
    <BrandMark className="h-11 w-11 text-[#F4F1EA] transition-transform duration-300 group-hover:scale-105" />
  );

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="jdn-intro-portal"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: effectiveReducedMotion ? 1 : 1.03 }}
          transition={{ duration: effectiveReducedMotion ? 0.15 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-start pt-8 sm:pt-10"
        >
          {/* Compact JDN-style top-center bone-white 3D Logo + hover-revealed minimalist social row */}
          <div
            className="pointer-events-auto flex flex-col items-center px-6 pb-4"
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
              className="group relative flex h-16 w-16 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-[#F4F1EA]"
            >
              {hydrated && graphicsQuality !== 'off' ? (
                <div className="pointer-events-none flex h-28 w-28 shrink-0 items-center justify-center">
                  <WebGLErrorBoundary fallback={svgLogoFallback}>
                    <Canvas
                      dpr={[2, 3]}
                      camera={{ position: [0, 0, 3.6], fov: 42 }}
                      gl={{
                        antialias: true,
                        alpha: true,
                        powerPreference: 'high-performance',
                      }}
                    >
                      <LogoA3D
                        hovered={revealed}
                        reducedMotion={effectiveReducedMotion}
                      />
                    </Canvas>
                  </WebGLErrorBoundary>
                </div>
              ) : (
                svgLogoFallback
              )}
              <span className="sr-only">Enter Adam Rizky Febrian portfolio</span>
            </button>

            <div
              className={`mt-2 flex items-center gap-5 transition-all duration-300 ${
                revealed
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none -translate-y-1 opacity-0'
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
                  className="flex h-8 w-8 items-center justify-center text-[#F4F1EA]/65 transition-colors duration-200 hover:text-pure"
                >
                  <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
