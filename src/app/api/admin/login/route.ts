import { NextResponse } from 'next/server';
import {
  buildSessionCookieHeader,
  signSessionToken,
  verifyAdminCredentials,
} from '@/lib/auth/session';
import { handleApiError, readJsonWithLimit } from '@/lib/http/api-error';
import { createRateLimiter, extractClientIp } from '@/lib/security/rate-limit';
import { adminLoginSchema } from '@/lib/validation/schemas';

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
});

const globalLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
});

export function resetLoginRateLimiter(): void {
  loginLimiter.reset();
  globalLoginLimiter.reset();
}

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const perIpLimit = loginLimiter.check(ip);
  const globalLimit = globalLoginLimiter.check('global');
  if (!perIpLimit.allowed || !globalLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many login attempts. Please try again later.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await readJsonWithLimit(request, 16 * 1024);
  } catch (err) {
    return handleApiError(err);
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Invalid email or password format.' },
      { status: 400 }
    );
  }

  const valid = await verifyAdminCredentials(
    parsed.data.email,
    parsed.data.password
  );
  if (!valid) {
    return NextResponse.json(
      { success: false, error: 'Invalid credentials.' },
      { status: 401 }
    );
  }

  const token = await signSessionToken(parsed.data.email.trim().toLowerCase());
  const response = NextResponse.json({
    success: true,
    data: { email: parsed.data.email.trim().toLowerCase() },
  });
  response.headers.set('Set-Cookie', buildSessionCookieHeader(token, request));
  return response;
}
