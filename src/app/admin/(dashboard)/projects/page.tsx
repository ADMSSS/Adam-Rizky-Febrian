import { listAllProjects } from '@/lib/repositories/projects';
import { ProjectsAdminClient } from '@/components/admin/ProjectsAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage() {
  const projects = await listAllProjects();
  return <ProjectsAdminClient initialProjects={projects} />;
}
