export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly resetAt: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  reset(key?: string): void;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}): RateLimiter {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string): RateLimitResult {
      const now = Date.now();
      const cutoff = now - options.windowMs;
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
  };
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'local';
}
