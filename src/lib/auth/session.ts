import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const ADMIN_COOKIE_NAME = 'portfolio_admin_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export interface AdminSession {
  readonly email: string;
}

function isLocalDevOrTestEnv(): boolean {
  const env = process.env.NODE_ENV;
  return env === 'development' || env === 'test';
}

function isExplicitLocalLoopbackHttp(request?: Request): boolean {
  if (!request) return false;
  try {
    const forwardedProto = request.headers
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto === 'https') return false;
    const url = new URL(request.url);
    return (
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function shouldUseSecureCookie(request?: Request): boolean {
  if (request) {
    const forwardedProto = request.headers
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto === 'https') return true;
    try {
      const url = new URL(request.url);
      if (url.protocol === 'https:') return true;
    } catch {
      // Fall through to env check
    }
    if (isExplicitLocalLoopbackHttp(request)) {
      return false;
    }
  }
  return !isLocalDevOrTestEnv();
}

function getSessionSecretKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 characters');
  }
  return new TextEncoder().encode(secret);
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function resolveConfiguredPasswordHash(): string {
  const b64 = (process.env.ADMIN_PASSWORD_HASH_B64 ?? '').trim();
  if (b64) {
    try {
      const decoded = Buffer.from(b64, 'base64').toString('utf8').trim();
      if (decoded.startsWith('$2')) {
        return decoded;
      }
    } catch {
      // Ignore malformed base64 and fall through
    }
  }
  return (process.env.ADMIN_PASSWORD_HASH ?? '').trim();
}

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<boolean> {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  if (!expectedEmail) return false;

  const normalizedInput = email.trim().toLowerCase();
  const emailMatches = safeEqualString(normalizedInput, expectedEmail);

  const hash = resolveConfiguredPasswordHash();
  if (hash) {
    const hashMatches = await bcrypt.compare(password, hash);
    return emailMatches && hashMatches;
  }

  if (!isLocalDevOrTestEnv()) {
    return false;
  }

  const devPassword = process.env.ADMIN_PASSWORD ?? '';
  if (!devPassword) return false;
  return emailMatches && safeEqualString(password, devPassword);
}

export async function signSessionToken(email: string): Promise<string> {
  const key = getSessionSecretKey();
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key);
}

export async function verifySessionToken(
  token: string
): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const key = getSessionSecretKey();
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    if (typeof payload.email !== 'string' || !payload.email) {
      return null;
    }
    return { email: payload.email };
  } catch {
    return null;
  }
}

export function extractCookieValue(
  cookieHeader: string | null,
  name: string
): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function getAdminSessionFromRequest(
  request: Request
): Promise<AdminSession | null> {
  const token = extractCookieValue(
    request.headers.get('cookie'),
    ADMIN_COOKIE_NAME
  );
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const store = await cookies();
    const token = store.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function requireAdminSession(
  request?: Request
): Promise<AdminSession> {
  const session = request
    ? await getAdminSessionFromRequest(request)
    : await getAdminSession();
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}

export async function requireAdminPageSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }
  return session;
}

export function buildSessionCookieHeader(
  token: string,
  request?: Request
): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (shouldUseSecureCookie(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(request?: Request): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (shouldUseSecureCookie(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
