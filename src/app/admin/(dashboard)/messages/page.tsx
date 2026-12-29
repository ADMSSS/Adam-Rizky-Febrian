import { listMessages } from '@/lib/repositories/messages';
import { MessagesAdminClient } from '@/components/admin/MessagesAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  const messages = await listMessages();
  return <MessagesAdminClient initialMessages={messages} />;
}
