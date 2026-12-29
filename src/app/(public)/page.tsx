import { listCapabilities, listExperiences } from '@/lib/repositories/content';
import { listPublicProjects } from '@/lib/repositories/projects';
import { getSiteSettings } from '@/lib/repositories/site-settings';
import { HeroSection } from '@/components/home/HeroSection';
import { ShowreelSection } from '@/components/home/ShowreelSection';
import { ProjectsListSection } from '@/components/home/ProjectsListSection';
import { CapabilitiesSection } from '@/components/home/CapabilitiesSection';
import { ExperienceSection } from '@/components/home/ExperienceSection';
import { LetsGetToWorkSection } from '@/components/home/LetsGetToWorkSection';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [settings, projects, capabilities, experiences] = await Promise.all([
    getSiteSettings(),
    listPublicProjects(),
    listCapabilities(),
    listExperiences(),
  ]);

  const featuredProjects = projects.filter((p) => p.featured);
  const homeProjects = featuredProjects.length > 0 ? featuredProjects : projects;

  return (
    <>
      <HeroSection settings={settings} />
      <ShowreelSection settings={settings} />
      <ProjectsListSection projects={homeProjects} />
      <CapabilitiesSection capabilities={capabilities} />
      <ExperienceSection experiences={experiences} />
      <LetsGetToWorkSection settings={settings} />
    </>
  );
}
