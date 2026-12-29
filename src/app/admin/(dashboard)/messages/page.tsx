import { requireAdminPageSession } from '@/lib/auth/session';
import { listMessages } from '@/lib/repositories/messages';
import { MessagesAdminClient } from '@/components/admin/MessagesAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  await requireAdminPageSession();
  const messages = await listMessages();
  return <MessagesAdminClient initialMessages={messages} />;
}
