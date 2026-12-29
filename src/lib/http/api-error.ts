import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { UnauthorizedError } from '@/lib/auth/session';
import { DuplicateSlugError } from '@/lib/repositories/projects';

export class PayloadTooLargeError extends Error {
  constructor(message = 'Request payload too large.') {
    super(message);
    this.name = 'PayloadTooLargeError';
  }
}

export async function readJsonWithLimit(
  request: Request,
  maxBytes = 128 * 1024
): Promise<unknown> {
  const contentLength = request.headers.get('content-length');
  if (contentLength) {
    const declared = Number.parseInt(contentLength, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new PayloadTooLargeError();
    }
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
    throw new PayloadTooLargeError();
  }
  return JSON.parse(rawText) as unknown;
}

export function handleApiError(err: unknown) {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }
  if (err instanceof PayloadTooLargeError) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 413 }
    );
  }
  if (err instanceof SyntaxError) {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON payload.' },
      { status: 400 }
    );
  }
  if (err instanceof DuplicateSlugError) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 409 }
    );
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: err.issues[0]?.message ?? 'Invalid request data.',
      },
      { status: 400 }
    );
  }
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2025'
  ) {
    return NextResponse.json(
      { success: false, error: 'Resource not found.' },
      { status: 404 }
    );
  }
  return NextResponse.json(
    { success: false, error: 'Internal server error.' },
    { status: 500 }
  );
}
