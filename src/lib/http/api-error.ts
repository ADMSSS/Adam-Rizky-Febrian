import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { UnauthorizedError } from '@/lib/auth/session';
import { DuplicateSlugError } from '@/lib/repositories/projects';

export function handleApiError(err: unknown) {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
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
