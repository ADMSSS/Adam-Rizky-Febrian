import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';
import { listMessages } from '@/lib/repositories/messages';
import { MESSAGE_STATUSES, type MessageStatus } from '@/lib/types';

export async function GET(request: Request) {
  try {
    await requireAdminSession(request);
    const url = new URL(request.url);
    const statusParam = url.searchParams.get('status');
    const status =
      statusParam && (MESSAGE_STATUSES as readonly string[]).includes(statusParam)
        ? (statusParam as MessageStatus)
        : undefined;
    const items = await listMessages(status);
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}
