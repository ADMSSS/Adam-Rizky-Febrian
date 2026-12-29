import { NextResponse } from 'next/server';
import { getProjectBySlug } from '@/lib/repositories/projects';
import { handleApiError } from '@/lib/http/api-error';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const project = await getProjectBySlug(slug, false);
    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: project });
  } catch (err) {
    return handleApiError(err);
  }
}
