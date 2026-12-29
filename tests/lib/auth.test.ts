// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import bcrypt from 'bcryptjs';
import {
  ADMIN_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  verifyAdminCredentials,
} from '@/lib/auth/session';
import { POST as loginPost, resetLoginRateLimiter } from '@/app/api/admin/login/route';
import { GET as meGet } from '@/app/api/admin/me/route';

const ORIGINAL_ENV = { ...process.env };

describe('admin auth & session', () => {
  beforeEach(() => {
    process.env.ADMIN_EMAIL = 'adamrizkypublik230205@gmail.com';
    process.env.ADMIN_PASSWORD = 'local-dev-password';
    process.env.ADMIN_PASSWORD_HASH = '';
    process.env.ADMIN_PASSWORD_HASH_B64 = '';
    process.env.ADMIN_SESSION_SECRET = 'test-secret-with-more-than-32-characters-0001';
    process.env.TRUST_PROXY_HOPS = '1';
    resetLoginRateLimiter();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('verifies credentials against ADMIN_PASSWORD_HASH_B64 (immune to dotenv-expand)', async () => {
    const hash = await bcrypt.hash('b64-protected-pass', 4);
    process.env.ADMIN_PASSWORD_HASH = '';
    process.env.ADMIN_PASSWORD_HASH_B64 = Buffer.from(hash, 'utf8').toString('base64');
    process.env.ADMIN_PASSWORD = 'wrong-fallback-ignored';

    expect(
      await verifyAdminCredentials('adamrizkypublik230205@gmail.com', 'b64-protected-pass')
    ).toBe(true);
    expect(
      await verifyAdminCredentials('adamrizkypublik230205@gmail.com', 'wrong-fallback-ignored')
    ).toBe(false);
  });

  it('verifies credentials against bcrypt hash when set and rejects wrong password', async () => {
    const hash = await bcrypt.hash('super-strong-pass', 4);
    process.env.ADMIN_PASSWORD_HASH = hash;
    process.env.ADMIN_PASSWORD = 'wrong-fallback-ignored';

    expect(
      await verifyAdminCredentials('adamrizkypublik230205@gmail.com', 'super-strong-pass')
    ).toBe(true);
    expect(
      await verifyAdminCredentials('adamrizkypublik230205@gmail.com', 'wrong-fallback-ignored')
    ).toBe(false);
    expect(
      await verifyAdminCredentials('other@example.com', 'super-strong-pass')
    ).toBe(false);
  });

  it('round-trips valid JWT session token and rejects tampered tokens', async () => {
    const token = await signSessionToken('adamrizkypublik230205@gmail.com');
    const session = await verifySessionToken(token);
    expect(session?.email).toBe('adamrizkypublik230205@gmail.com');

    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it('sets HttpOnly SameSite cookie on login and enforces 429 rate limit after 10 attempts', async () => {
    const okReq = new Request('http://localhost/api/admin/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.10',
      },
      body: JSON.stringify({
        email: 'adamrizkypublik230205@gmail.com',
        password: 'local-dev-password',
      }),
    });

    const okRes = await loginPost(okReq);
    expect(okRes.status).toBe(200);
    const setCookie = okRes.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(ADMIN_COOKIE_NAME);
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=lax');

    // Trigger 10 failed attempts on a distinct IP, then 11th should 429
    for (let i = 0; i < 10; i++) {
      const failReq = new Request('http://localhost/api/admin/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.99',
        },
        body: JSON.stringify({
          email: 'adamrizkypublik230205@gmail.com',
          password: 'bad-password',
        }),
      });
      const res = await loginPost(failReq);
      expect(res.status).toBe(401);
    }

    const throttledReq = new Request('http://localhost/api/admin/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.99',
      },
      body: JSON.stringify({
        email: 'adamrizkypublik230205@gmail.com',
        password: 'local-dev-password',
      }),
    });
    const throttledRes = await loginPost(throttledReq);
    expect(throttledRes.status).toBe(429);
  });

  it('returns 401 on GET /api/admin/me without valid session cookie', async () => {
    const req = new Request('http://localhost/api/admin/me');
    const res = await meGet(req);
    expect(res.status).toBe(401);
  });
});
