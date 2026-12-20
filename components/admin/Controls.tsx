'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

const btn =
  'rounded-full border border-gold-400/30 px-3.5 py-1.5 text-xs font-medium text-blush-100 transition hover:border-gold-300/70 hover:bg-white/5 disabled:opacity-50';

export function AdminControls() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [auto, setAuto] = useState(false);

  const refresh = () => startTransition(() => router.refresh());

  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => router.refresh(), 10_000);
    return () => window.clearInterval(t);
  }, [auto, router]);

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={btn} onClick={refresh} disabled={pending}>
        {pending ? 'Actualizando…' : 'Actualizar'}
      </button>
      <button
        type="button"
        className={`${btn} ${auto ? 'border-gold-300/70 bg-gold-300/10 text-gold-200' : ''}`}
        onClick={() => setAuto((a) => !a)}
        aria-pressed={auto}
      >
        Auto 10 s: {auto ? 'sí' : 'no'}
      </button>
      <button type="button" className={btn} onClick={logout}>
        Salir
      </button>
    </div>
  );
}
