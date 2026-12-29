import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRateLimiter } from '@/lib/security/rate-limit';

describe('createRateLimiter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows requests up to maxRequests, blocks over limit, and resets after windowMs', () => {
    vi.useFakeTimers();
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });

    expect(limiter.check('127.0.0.1').allowed).toBe(true);
    expect(limiter.check('127.0.0.1').allowed).toBe(true);

    const blocked = limiter.check('127.0.0.1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Different key stays independent
    expect(limiter.check('10.0.0.2').allowed).toBe(true);

    // Window expires
    vi.advanceTimersByTime(61_000);
    expect(limiter.check('127.0.0.1').allowed).toBe(true);
  });
});
