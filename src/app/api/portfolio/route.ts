import { NextResponse } from 'next/server';
import { listCapabilities, listExperiences } from '@/lib/repositories/content';
import { listPublicProjects } from '@/lib/repositories/projects';
import { getSiteSettings } from '@/lib/repositories/site-settings';
import { handleApiError } from '@/lib/http/api-error';

export async function GET() {
  try {
    const [settings, projects, capabilities, experiences] = await Promise.all([
      getSiteSettings(),
      listPublicProjects(),
      listCapabilities(),
      listExperiences(),
    ]);

    return NextResponse.json({
      success: true,
      data: { settings, projects, capabilities, experiences },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
