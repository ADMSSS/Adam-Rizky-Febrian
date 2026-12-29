import { NextResponse } from 'next/server';
import { PROJECT_CATEGORIES, type ProjectCategory } from '@/lib/types';
import { listPublicProjects } from '@/lib/repositories/projects';
import { handleApiError } from '@/lib/http/api-error';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const catParam = url.searchParams.get('category');
    const category =
      catParam && (PROJECT_CATEGORIES as readonly string[]).includes(catParam)
        ? (catParam as ProjectCategory)
        : undefined;

    const projects = await listPublicProjects(category);
    return NextResponse.json({ success: true, data: projects });
  } catch (err) {
    return handleApiError(err);
  }
}
