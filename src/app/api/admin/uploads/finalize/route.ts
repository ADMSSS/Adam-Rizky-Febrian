import { NextResponse } from 'next/server';
import { requireAdminSession, UnauthorizedError } from '@/lib/auth/session';
import { getStorageProvider, StorageValidationError } from '@/lib/storage';
import { uploadFinalizeSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  try {
    await requireAdminSession(request);
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = uploadFinalizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Invalid uploadToken.' },
      { status: 400 }
    );
  }

  try {
    const provider = getStorageProvider();
    const asset = await provider.finalizeUpload(parsed.data.uploadToken);
    return NextResponse.json({ success: true, data: asset });
  } catch (err) {
    if (err instanceof StorageValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: 'Failed to finalize upload.' }, { status: 500 });
  }
}
