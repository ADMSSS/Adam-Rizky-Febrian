import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';
import {
  deleteMessage,
  updateMessageStatus,
} from '@/lib/repositories/messages';
import { messageStatusUpdateSchema } from '@/lib/validation/schemas';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(request);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = messageStatusUpdateSchema.parse(body);
    const updated = await updateMessageStatus(id, parsed.status);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(request);
    const { id } = await context.params;
    await deleteMessage(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
