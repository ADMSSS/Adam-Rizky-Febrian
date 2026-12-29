import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';
import {
  createCapability,
  listCapabilities,
} from '@/lib/repositories/content';

export async function GET(request: Request) {
  try {
    await requireAdminSession(request);
    const items = await listCapabilities();
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession(request);
    const body = await request.json();
    const created = await createCapability(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
