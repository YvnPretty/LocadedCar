import { getAdminSession } from '@/lib/admin/access';
import { redirect } from 'next/navigation';
import AdminWorkspace from '@/components/admin/AdminWorkspace';
import AdminSessionBoundary from '@/components/admin/AdminSessionBoundary';
export const dynamic = 'force-dynamic';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect('/acceso');
  return <AdminSessionBoundary expiresAt={session.expiresAt.toISOString()}><AdminWorkspace>{children}</AdminWorkspace></AdminSessionBoundary>;
}
