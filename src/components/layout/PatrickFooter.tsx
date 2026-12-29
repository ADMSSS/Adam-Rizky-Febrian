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
    <footer className="mt-16 border-t border-slate-border bg-obsidian">
      <div className="mx-auto w-full max-w-7xl px-6 pt-16 pb-10 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3">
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

        <div className="mt-16 overflow-hidden">
          <p className="select-none font-display text-[clamp(3.1rem,13vw,11.5rem)] font-extrabold leading-[0.88] tracking-[-0.04em] text-pure">
            {wordmarkBase}
            {hasTrailingDot ? <span className="text-gold">.</span> : null}
          </p>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-border pt-6 font-mono text-xs text-slate-muted">
          <span>
            &copy; {new Date().getFullYear()} {settings.displayName}. All rights reserved.
          </span>
          <Link
            href="/admin"
            className="transition-colors hover:text-gold"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
