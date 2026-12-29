import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError, readJsonWithLimit } from '@/lib/http/api-error';
import { createProject, listAllProjects } from '@/lib/repositories/projects';
import { projectCreateSchema } from '@/lib/validation/schemas';

export async function GET(request: Request) {
  try {
    await requireAdminSession(request);
    const projects = await listAllProjects();
    return NextResponse.json({ success: true, data: projects });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession(request);
    const body = await readJsonWithLimit(request, 128 * 1024);
    const parsed = projectCreateSchema.parse(body);
    const created = await createProject(parsed);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
