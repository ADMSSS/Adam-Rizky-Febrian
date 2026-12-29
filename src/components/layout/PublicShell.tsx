'use client';

import { usePathname } from 'next/navigation';
import { PortfolioProvider, usePortfolioStore } from '@/lib/store/portfolio-store';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import { CosmicStage } from '@/components/three/CosmicStage';
import { JdnIntroPortal } from '@/components/intro/JdnIntroPortal';
import { AdamSettingsBar } from '@/components/nav/AdamSettingsBar';
import { PatrickFooter } from '@/components/layout/PatrickFooter';
import type { SiteSettingsDTO } from '@/lib/types';

interface PublicShellProps {
  readonly settings: SiteSettingsDTO;
  readonly children: React.ReactNode;
}

function ShellInner({ settings, children }: PublicShellProps) {
  const pathname = usePathname() ?? '/';
  const { shouldShowIntro } = usePortfolioStore();
  const introActive = shouldShowIntro(pathname);

  return (
    <>
      <CosmicStage pathname={pathname} />
      <JdnIntroPortal settings={settings} />
      <AdamSettingsBar />

      <div
        className={`relative z-10 transition-opacity duration-700 ${
          introActive
            ? 'pointer-events-none h-screen overflow-hidden opacity-0'
            : 'opacity-100'
        }`}
        aria-hidden={introActive}
        inert={introActive}
      >
        <main>{children}</main>
        <PatrickFooter settings={settings} />
      </div>
    </>
  );
}

export function PublicShell({ settings, children }: PublicShellProps) {
  return (
    <PortfolioProvider>
      <SmoothScrollProvider>
        <ShellInner settings={settings}>{children}</ShellInner>
      </SmoothScrollProvider>
    </PortfolioProvider>
  );
}
