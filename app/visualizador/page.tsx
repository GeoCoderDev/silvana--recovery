import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Dashboard } from '@/components/admin/Dashboard';
import { LoginForm } from '@/components/admin/LoginForm';
import { Backdrop } from '@/components/ui/Backdrop';
import { ADMIN_COOKIE, isAdminToken, loadAdminData } from '@/lib/server/admin';
import { getEnv } from '@/lib/server/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '·', robots: { index: false, follow: false } };

type SearchParams = Promise<{ vista?: string; orden?: string }>;

export default async function VisualizadorPage({ searchParams }: { searchParams: SearchParams }) {
  const configured = Boolean(getEnv().CLAVE_VISUALIZACION);
  const authed = isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value);

  const shell = (children: React.ReactNode) => (
    <>
      <Backdrop />
      <main className="relative z-10 flex min-h-dvh justify-center px-4 py-8 sm:px-6">{children}</main>
    </>
  );

  if (!authed) {
    return shell(
      <div className="flex w-full items-center justify-center">
        <LoginForm configured={configured} />
      </div>,
    );
  }

  const q = await searchParams;
  const vista = q.vista === 'timeline' ? 'timeline' : 'visitantes';
  const orden = q.orden === 'asc' ? 'asc' : 'desc';
  const data = await loadAdminData();

  return shell(<Dashboard data={data} vista={vista} orden={orden} />);
}
