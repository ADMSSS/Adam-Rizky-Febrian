import Link from 'next/link';
import { requireAdminPageSession } from '@/lib/auth/session';
import { listAllProjects } from '@/lib/repositories/projects';
import { listMessages } from '@/lib/repositories/messages';
import { listCapabilities, listExperiences } from '@/lib/repositories/content';
import { getSiteSettings } from '@/lib/repositories/site-settings';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  await requireAdminPageSession();
  const [projects, messages, capabilities, experiences, settings] =
    await Promise.all([
      listAllProjects(),
      listMessages(),
      listCapabilities(),
      listExperiences(),
      getSiteSettings(),
    ]);

  const publishedCount = projects.filter((p) => p.published).length;
  const draftCount = projects.length - publishedCount;
  const unreadCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="space-y-2 border-b border-slate-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-gold">
          Overview
        </p>
        <h1 className="font-display text-3xl font-bold text-pure">
          {settings.displayName} Studio
        </h1>
        <p className="text-sm text-slate-muted">
          Live database summary and direct shortcuts to update your 3D showcase, media, and inbox.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/admin/projects"
          className="rounded-2xl border border-slate-border bg-obsidian-base p-6 transition-colors hover:border-gold"
        >
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-muted">
            Projects
          </p>
          <p className="mt-3 font-display text-4xl font-bold text-pure">
            {publishedCount}
          </p>
          <p className="mt-1 font-mono text-xs text-gold">
            {draftCount} draft{draftCount === 1 ? '' : 's'}
          </p>
        </Link>

        <Link
          href="/admin/messages"
          className="rounded-2xl border border-slate-border bg-obsidian-base p-6 transition-colors hover:border-gold"
        >
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-muted">
            Contact Inbox
          </p>
          <p className="mt-3 font-display text-4xl font-bold text-pure">
            {unreadCount}
          </p>
          <p className="mt-1 font-mono text-xs text-gold">
            unread of {messages.length} total
          </p>
        </Link>

        <Link
          href="/admin/content"
          className="rounded-2xl border border-slate-border bg-obsidian-base p-6 transition-colors hover:border-gold"
        >
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-muted">
            Capabilities &amp; Roles
          </p>
          <p className="mt-3 font-display text-4xl font-bold text-pure">
            {capabilities.length} / {experiences.length}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-muted">
            DOCK9 cards / Experience rows
          </p>
        </Link>
      </section>

      <section className="rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-lg font-bold text-pure">
          Quick Setup Checklist
        </h2>
        <ul className="mt-4 space-y-3 text-sm text-crisp">
          <li className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-border/70 pb-3">
            <span>Upload your `.glb` 3D background assets and replace sample projects</span>
            <Link
              href="/admin/projects"
              className="font-mono text-xs uppercase text-gold hover:underline"
            >
              Open Projects &amp; 3D
            </Link>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-border/70 pb-3">
            <span>Upload Showreel video and Portrait or 3D Character for Let&apos;s Get to Work</span>
            <Link
              href="/admin/profile"
              className="font-mono text-xs uppercase text-gold hover:underline"
            >
              Open Profile &amp; Media
            </Link>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2">
            <span>Add Fiverr / Upwork URLs once ready (auto-shown in Intro &amp; Footer)</span>
            <Link
              href="/admin/profile"
              className="font-mono text-xs uppercase text-gold hover:underline"
            >
              Edit Links
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
