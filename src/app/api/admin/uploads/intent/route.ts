import { NextResponse } from 'next/server';
import { requireAdminSession, UnauthorizedError } from '@/lib/auth/session';
import { getStorageProvider, StorageValidationError } from '@/lib/storage';
import { uploadIntentSchema } from '@/lib/validation/schemas';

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

  const parsed = uploadIntentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid upload intent.',
      },
      { status: 400 }
    );
  }

  try {
    const provider = getStorageProvider();
    const intent = await provider.createUploadIntent(parsed.data);
    return NextResponse.json({ success: true, data: intent });
  } catch (err) {
    if (err instanceof StorageValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: 'Failed to create upload intent.' }, { status: 500 });
  }
}
