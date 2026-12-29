import { NextResponse } from 'next/server';
import {
  buildClearSessionCookieHeader,
  requireAdminSession,
} from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';

export async function POST(request: Request) {
  try {
    await requireAdminSession(request);
    const response = NextResponse.json({ success: true });
    response.headers.set('Set-Cookie', buildClearSessionCookieHeader(request));
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
