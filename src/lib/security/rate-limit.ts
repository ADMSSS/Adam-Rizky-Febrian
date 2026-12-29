export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly resetAt: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  reset(key?: string): void;
  size(): number;
}

const DEFAULT_MAX_KEYS = 5_000;
const MAX_KEY_LENGTH = 64;

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  maxKeys?: number;
}): RateLimiter {
  const buckets = new Map<string, number[]>();
  const maxKeys = Math.max(1, options.maxKeys ?? DEFAULT_MAX_KEYS);

  const prune = (now: number) => {
    const cutoff = now - options.windowMs;
    for (const [k, timestamps] of buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        buckets.delete(k);
      } else {
        buckets.set(k, active);
      }
    }
    while (buckets.size >= maxKeys) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
  };

  return {
    check(rawKey: string): RateLimitResult {
      const key = rawKey.slice(0, MAX_KEY_LENGTH) || 'local';
      const now = Date.now();
      const cutoff = now - options.windowMs;

      if (!buckets.has(key) && buckets.size >= maxKeys) {
        prune(now);
      }

      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= options.maxRequests) {
        const oldest = active[0] ?? now;
        buckets.set(key, active);
        return {
          allowed: false,
          remaining: 0,
          resetAt: oldest + options.windowMs,
        };
      }

      const nextTimestamps = [...active, now];
      buckets.set(key, nextTimestamps);

      return {
        allowed: true,
        remaining: Math.max(0, options.maxRequests - nextTimestamps.length),
        resetAt: now + options.windowMs,
      };
    },

    reset(key?: string): void {
      if (key) {
        buckets.delete(key);
        return;
      }
      buckets.clear();
    },

    size(): number {
      return buckets.size;
    },
  };
}

export function extractClientIp(request: Request): string {
  const hopsRaw = (process.env.TRUST_PROXY_HOPS ?? '').trim();
  const hops = Number.parseInt(hopsRaw, 10);
  if (!Number.isInteger(hops) || hops <= 0) {
    return 'local';
  }

  const vercelIp = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if (vercelIp) return vercelIp.slice(0, MAX_KEY_LENGTH);

  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp.slice(0, MAX_KEY_LENGTH);

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      const idx = Math.max(0, parts.length - hops);
      const selected = parts[idx];
      if (selected) return selected.slice(0, MAX_KEY_LENGTH);
    }
  }

  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp ? realIp.slice(0, MAX_KEY_LENGTH) : 'local';
}
