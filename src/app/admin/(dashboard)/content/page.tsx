import { listCapabilities, listExperiences } from '@/lib/repositories/content';
import { ContentAdminClient } from '@/components/admin/ContentAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage() {
  const [capabilities, experiences] = await Promise.all([
    listCapabilities(),
    listExperiences(),
  ]);
  return (
    <ContentAdminClient
      initialCapabilities={capabilities}
      initialExperiences={experiences}
    />
  );
}
