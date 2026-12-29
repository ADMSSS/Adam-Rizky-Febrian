import { listPublicProjects } from '@/lib/repositories/projects';
import { WorkArchiveClient } from '@/components/work/WorkArchiveClient';

export const dynamic = 'force-dynamic';

export default async function WorkArchivePage() {
  const projects = await listPublicProjects();
  return <WorkArchiveClient projects={projects} />;
}
