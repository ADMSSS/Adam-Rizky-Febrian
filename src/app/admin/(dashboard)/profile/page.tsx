import { requireAdminPageSession } from '@/lib/auth/session';
import { getSiteSettings } from '@/lib/repositories/site-settings';
import { ProfileAdminClient } from '@/components/admin/ProfileAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  await requireAdminPageSession();
  const settings = await getSiteSettings();
  return <ProfileAdminClient initialSettings={settings} />;
}
