import { NextResponse } from 'next/server';
import { buildClearSessionCookieHeader } from '@/lib/auth/session';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.headers.set('Set-Cookie', buildClearSessionCookieHeader());
  return response;
}
