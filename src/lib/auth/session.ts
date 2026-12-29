import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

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

function getSessionSecretKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 characters');
  }
  return new TextEncoder().encode(secret);
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<boolean> {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  if (!expectedEmail) return false;

  const normalizedInput = email.trim().toLowerCase();
  const emailMatches = safeEqualString(normalizedInput, expectedEmail);

  const hash = (process.env.ADMIN_PASSWORD_HASH ?? '').trim();
  if (hash) {
    const hashMatches = await bcrypt.compare(password, hash);
    return emailMatches && hashMatches;
  }

  if (process.env.NODE_ENV === 'production') {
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
      return decodeURIComponent(part.slice(idx + 1).trim());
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

export function buildSessionCookieHeader(token: string): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}
