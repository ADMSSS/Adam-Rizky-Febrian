import { notFound } from 'next/navigation';
import {
  getProjectBySlug,
  listPublicProjects,
} from '@/lib/repositories/projects';
import { ProjectDetailClient } from '@/components/projects/ProjectDetailClient';

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({
  params,
}: {
  readonly params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug, false);

  if (!project) {
    notFound();
  }

  const all = await listPublicProjects();
  const idx = all.findIndex((p) => p.slug === project.slug);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;

  return (
    <ProjectDetailClient
      project={project}
      prevProject={prev ? { slug: prev.slug, title: prev.title } : null}
      nextProject={next ? { slug: next.slug, title: next.title } : null}
    />
  );
}
