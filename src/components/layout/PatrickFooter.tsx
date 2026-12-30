import Link from 'next/link';
import type { SiteSettingsDTO } from '@/lib/types';

interface PatrickFooterProps {
  readonly settings: SiteSettingsDTO;
}

export function PatrickFooter({ settings }: PatrickFooterProps) {
  const wordmark = settings.footerWordmark.trim() || 'adamrizky.';
  const hasTrailingDot = wordmark.endsWith('.');
  const wordmarkBase = hasTrailingDot ? wordmark.slice(0, -1) : wordmark;

  return (
    <div className="relative">
      {/* Seamless top blackout curtain transitioning from cosmic stage into pure solid #000000 */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-28 w-full bg-gradient-to-b from-transparent via-black/90 to-black"
      />

      <footer className="relative flex min-h-screen flex-col justify-between bg-black text-pure">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-6 pt-24 pb-10 sm:px-10 lg:px-14">
          <div className="grid grid-cols-1 gap-10 border-t border-white/10 pt-14 sm:grid-cols-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-pure">
                Website
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-muted">
                <li>
                  <Link href="/" className="transition-colors hover:text-pure">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/work" className="transition-colors hover:text-pure">
                    Work Archive
                  </Link>
                </li>
                <li>
                  <Link href="/#capabilities" className="transition-colors hover:text-pure">
                    Capabilities
                  </Link>
                </li>
                <li>
                  <Link href="/#experience" className="transition-colors hover:text-pure">
                    Experience
                  </Link>
                </li>
                <li>
                  <Link href="/#contact" className="transition-colors hover:text-pure">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-pure">
                Socials
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-muted">
                {settings.email ? (
                  <li>
                    <a
                      href={`mailto:${settings.email}`}
                      className="break-all transition-colors hover:text-pure"
                    >
                      {settings.email}
                    </a>
                  </li>
                ) : null}
                {settings.githubUrl ? (
                  <li>
                    <a
                      href={settings.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-pure"
                    >
                      GitHub
                    </a>
                  </li>
                ) : null}
                {settings.linkedinUrl ? (
                  <li>
                    <a
                      href={settings.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-pure"
                    >
                      LinkedIn
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-pure">
                Freelance
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-muted">
                {settings.fiverrUrl ? (
                  <li>
                    <a
                      href={settings.fiverrUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-gold"
                    >
                      Fiverr
                    </a>
                  </li>
                ) : null}
                {settings.upworkUrl ? (
                  <li>
                    <a
                      href={settings.upworkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-gold"
                    >
                      Upwork
                    </a>
                  </li>
                ) : null}
                <li>
                  <Link
                    href="/#contact"
                    className="transition-colors hover:text-gold"
                  >
                    Direct Inquiry
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-20">
            <div className="overflow-hidden">
              <p className="select-none font-display text-[clamp(2.4rem,9.2vw,8.4rem)] font-extrabold leading-[0.9] tracking-[-0.04em] text-pure">
                {wordmarkBase}
                {hasTrailingDot ? <span className="text-gold">.</span> : null}
              </p>
            </div>

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono text-xs text-slate-muted">
              <span>
                &copy; {new Date().getFullYear()} {settings.displayName}. All rights reserved.
              </span>
              <a
                href="#top"
                className="transition-colors hover:text-pure"
              >
                Back to top ↑
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
