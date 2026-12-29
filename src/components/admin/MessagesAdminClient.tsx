'use client';

import { useMemo, useState } from 'react';
import { Archive, Check, Mail, MailOpen, Trash2 } from 'lucide-react';
import type { ContactMessageDTO, MessageStatus } from '@/lib/types';

interface MessagesAdminClientProps {
  readonly initialMessages: readonly ContactMessageDTO[];
}

function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

export function MessagesAdminClient({
  initialMessages,
}: MessagesAdminClientProps) {
  const [messages, setMessages] =
    useState<readonly ContactMessageDTO[]>(initialMessages);
  const [filter, setFilter] = useState<'all' | MessageStatus>('all');
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'all') return messages;
    return messages.filter((m) => m.status === filter);
  }, [messages, filter]);

  const updateStatus = async (id: string, status: MessageStatus) => {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/messages/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setErrorMsg('Could not update message status.');
        return;
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status } : m))
      );
    } catch {
      setErrorMsg('Network error while updating message.');
    }
  };

  const removeMessage = async (id: string) => {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setErrorMsg('Could not delete message.');
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch {
      setErrorMsg('Network error while deleting message.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-gold">
            Contact Inbox
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-pure">
            Client &amp; Recruiter Inquiries
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'unread', 'read', 'archived'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-10 rounded-full border px-4 font-mono text-xs uppercase ${
                filter === tab
                  ? 'border-gold bg-gold font-semibold text-obsidian'
                  : 'border-slate-border bg-obsidian-base text-slate-muted hover:text-crisp'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {errorMsg ? (
        <p role="alert" className="font-mono text-xs text-gold-bright">
          {errorMsg}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-border bg-obsidian-base p-10 text-center">
          <p className="text-sm text-slate-muted">
            No messages in this view yet. Submissions from Let&apos;s Get to Work will arrive here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((msg) => (
            <article
              key={msg.id}
              className={`rounded-2xl border p-5 ${
                msg.status === 'unread'
                  ? 'border-gold/60 bg-obsidian-base'
                  : 'border-slate-border bg-obsidian-base/70'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-lg font-bold text-pure">
                      {msg.name}
                    </h2>
                    <span className="rounded border border-slate-border px-2 py-0.5 font-mono text-[10px] uppercase text-gold">
                      {msg.inquiryType}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-slate-muted">
                      {msg.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-muted">
                    {msg.email} · {formatUtcTimestamp(msg.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.inquiryType}`)}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-gold/50 px-3 font-mono text-xs text-gold hover:bg-gold hover:text-obsidian"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Reply
                  </a>
                  {msg.status !== 'read' ? (
                    <button
                      type="button"
                      onClick={() => void updateStatus(msg.id, 'read')}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-border px-3 font-mono text-xs text-crisp hover:border-gold"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Read
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void updateStatus(msg.id, 'unread')}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-border px-3 font-mono text-xs text-slate-muted hover:border-gold hover:text-crisp"
                    >
                      <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Unread
                    </button>
                  )}
                  {msg.status !== 'archived' ? (
                    <button
                      type="button"
                      onClick={() => void updateStatus(msg.id, 'archived')}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-border px-3 font-mono text-xs text-slate-muted hover:border-gold hover:text-crisp"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      Archive
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Delete message from ${msg.name}`}
                    onClick={() => void removeMessage(msg.id)}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-border px-3 text-slate-muted hover:border-gold hover:text-gold"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="mt-4 whitespace-pre-wrap border-t border-slate-border/70 pt-4 text-sm leading-relaxed text-crisp">
                {msg.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
