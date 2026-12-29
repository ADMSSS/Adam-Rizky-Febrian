import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { listMessages } from '@/lib/repositories/messages';
import { AdminSidebar } from '@/components/admin/AdminSidebar';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  const unread = await listMessages('unread');

  return (
    <div className="min-h-screen bg-obsidian text-crisp lg:flex">
      <AdminSidebar adminEmail={session.email} unreadCount={unread.length} />
      <main className="min-w-0 flex-1 px-6 py-8 sm:px-10">{children}</main>
    </div>
  );
}
