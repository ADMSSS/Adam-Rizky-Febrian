import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';
import {
  deleteExperience,
  updateExperience,
} from '@/lib/repositories/content';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(request);
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateExperience(id, body);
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
    await deleteExperience(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
