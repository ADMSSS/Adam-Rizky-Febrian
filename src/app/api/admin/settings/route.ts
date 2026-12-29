import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';
import {
  getSiteSettings,
  updateSiteSettings,
} from '@/lib/repositories/site-settings';

export async function GET(request: Request) {
  try {
    await requireAdminSession(request);
    const settings = await getSiteSettings();
    return NextResponse.json({ success: true, data: settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdminSession(request);
    const body = await request.json();
    const updated = await updateSiteSettings(body);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
