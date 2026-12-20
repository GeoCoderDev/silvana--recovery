'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Spinner, Title } from '@/components/ui/Card';

const MESSAGES: Record<number, string> = {
  401: 'Clave incorrecta.',
  429: 'Demasiados intentos. Espera unos 15 minutos.',
  503: 'Falta configurar CLAVE_VISUALIZACION en el servidor.',
};

export function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(configured ? null : MESSAGES[503]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!key || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
        credentials: 'same-origin',
      });
      if (res.ok) {
        setKey('');
        router.refresh();
        return;
      }
      setError(MESSAGES[res.status] ?? 'No se pudo entrar. Inténtalo de nuevo.');
    } catch {
      setError('Sin conexión. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Title>Visualizador</Title>
      <form onSubmit={onSubmit} className="mt-8" noValidate>
        <label htmlFor="admin-key" className="sr-only">
          Clave
        </label>
        <input
          id="admin-key"
          type="password"
          className="field"
          style={{ letterSpacing: 'normal', fontSize: '1.05rem' }}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Clave"
          value={key}
          disabled={busy || !configured}
          onChange={(e) => setKey(e.target.value)}
          autoFocus
        />
        <div className="mt-3 min-h-[1.5rem] text-center text-sm text-blush-300" aria-live="polite">
          {error}
        </div>
        <button type="submit" className="btn-gold mt-2 flex items-center justify-center gap-2" disabled={!key || busy || !configured}>
          {busy ? <Spinner /> : null}
          Entrar
        </button>
      </form>
    </Card>
  );
}
