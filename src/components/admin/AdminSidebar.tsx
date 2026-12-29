'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FolderKanban,
  UserCog,
  Layers,
  Inbox,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
      { href: '/admin/projects', label: 'Projects & 3D', icon: FolderKanban, exact: false },
      { href: '/admin/profile', label: 'Profile & Media', icon: UserCog, exact: false },
      { href: '/admin/content', label: 'Capabilities & Roles', icon: Layers, exact: false },
      { href: '/admin/messages', label: 'Contact Inbox', icon: Inbox, exact: false },
    ],
  },
] as const;

interface AdminSidebarProps {
  readonly adminEmail: string;
  readonly unreadCount: number;
}

export function AdminSidebar({ adminEmail, unreadCount }: AdminSidebarProps) {
  const pathname = usePathname() ?? '/admin';
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-slate-border pb-4">
          <Link href="/admin" className="flex items-center gap-3">
            <BrandMark className="h-6 w-6 text-gold" />
            <div>
              <p className="font-display text-sm font-bold text-pure">
                Admin Studio
              </p>
              <p className="max-w-[160px] truncate font-mono text-[10px] text-slate-muted">
                {adminEmail}
              </p>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-border text-crisp lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-2">
            <p className="px-3 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-muted">
              {group.label}
            </p>
            <nav aria-label="Admin navigation" className="space-y-1">
              {group.items.map(({ href, label, icon: Icon, exact }) => {
                const active = exact
                  ? pathname === href
                  : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-11 items-center justify-between rounded-lg border px-3 text-sm transition-colors ${
                      active
                        ? 'border-gold/60 bg-slate-surface font-semibold text-pure'
                        : 'border-transparent text-slate-muted hover:border-slate-border hover:bg-slate-surface/50 hover:text-crisp'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-gold' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                    </span>
                    {href === '/admin/messages' && unreadCount > 0 ? (
                      <span className="rounded-full bg-gold px-2 py-0.5 font-mono text-[10px] font-bold text-obsidian">
                        {unreadCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-slate-border pt-4">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-3 rounded-lg border border-slate-border px-3 text-xs font-mono uppercase tracking-[0.14em] text-crisp transition-colors hover:border-gold hover:text-gold"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          View Live Site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-transparent px-3 font-mono text-xs uppercase tracking-[0.14em] text-slate-muted transition-colors hover:border-slate-border hover:text-pure"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-border bg-obsidian-base px-4 py-3 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <BrandMark className="h-5 w-5 text-gold" />
          <span className="font-display text-sm font-bold text-pure">
            Admin Studio
          </span>
        </Link>
        <button
          ref={triggerRef}
          type="button"
          aria-label="Open admin navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-border text-crisp"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-obsidian/80 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-slate-border bg-obsidian-base"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      ) : null}

      {/* Desktop Rail */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-border bg-obsidian-base lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>
    </>
  );
}
