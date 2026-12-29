import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/http/api-error';
import { createProject, listAllProjects } from '@/lib/repositories/projects';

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
    const body = await request.json();
    const created = await createProject(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
