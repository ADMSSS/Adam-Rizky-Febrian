'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandMark } from '@/components/brand/BrandMark';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        setError(json.error ?? 'Sign in failed.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-obsidian px-6 py-12">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-border bg-obsidian-base p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark className="h-10 w-10 text-gold" />
          <h1 className="font-display text-2xl font-bold text-pure">
            Admin Studio Sign In
          </h1>
          <p className="text-sm text-slate-muted">
            Manage projects, 3D models, showreel media, and contact inquiries.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block font-mono text-xs uppercase tracking-[0.14em] text-crisp"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3.5 text-sm text-pure placeholder:text-slate-muted focus:border-gold"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block font-mono text-xs uppercase tracking-[0.14em] text-crisp"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3.5 text-sm text-pure placeholder:text-slate-muted focus:border-gold"
            />
          </div>

          {error ? (
            <p role="alert" className="font-mono text-xs text-gold-bright">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="min-h-12 w-full rounded-full bg-gold font-sans text-sm font-semibold text-obsidian transition-colors hover:bg-gold-bright disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="border-t border-slate-border pt-4 text-center">
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-[0.16em] text-slate-muted transition-colors hover:text-gold"
          >
            Back to Portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}
