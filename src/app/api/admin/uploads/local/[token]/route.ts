import { NextResponse } from 'next/server';
import { requireAdminSession, UnauthorizedError } from '@/lib/auth/session';
import {
  StorageValidationError,
  writeLocalUploadPart,
} from '@/lib/storage/local-driver';

export async function PUT(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    await requireAdminSession(request);
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }

  const { token } = await context.params;
  try {
    const arrayBuffer = await request.arrayBuffer();
    await writeLocalUploadPart(decodeURIComponent(token), new Uint8Array(arrayBuffer));
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof StorageValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: 'Upload transfer failed.' }, { status: 500 });
  }
}
