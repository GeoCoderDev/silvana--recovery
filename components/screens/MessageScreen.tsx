'use client';

import { useState, type FormEvent } from 'react';
import { api } from '@/lib/client/api';
import { useDraftSync } from '@/hooks/useDraftSync';
import type { ClientState } from '@/lib/types';
import { Card, Spinner } from '@/components/ui/Card';
import { PhoneInput } from '@/components/ui/PhoneInput';

type Props = { message: string; draft: string; onState: (s: ClientState) => void };

export function MessageScreen({ message, draft, onState }: Props) {
  const [phone, setPhone] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  // Autoguardado silencioso: sin alertas, spinners ni bloqueos en la UI.
  const { cancel } = useDraftSync(phone, draft, !busy);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phone.length !== 9 || busy) return;
    cancel();
    setBusy(true);
    setError(false);
    try {
      const r = await api.submit(phone);
      onState(r.state);
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <Card>
      <p className="animate-fade-up text-balance text-center font-display text-[1.45rem] font-medium italic leading-[1.45] text-blush-100 sm:text-[1.6rem]">
        {message}
      </p>

      <form onSubmit={onSubmit} className="mt-9" noValidate>
        <PhoneInput
          id="reply-phone"
          label="Tu número de celular (9 dígitos)"
          value={phone}
          onChange={setPhone}
          disabled={busy}
          autoFocus
        />

        <p className="mt-4 text-balance text-center text-[0.72rem] leading-snug text-blush-200/45">
          Se va guardando mientras escribes, por si se cierra la pantalla 💌
        </p>

        <div className="mt-4 min-h-[1.5rem] text-center text-sm text-blush-300" aria-live="polite">
          {error ? 'No se pudo enviar. Inténtalo otra vez 🙈' : ''}
        </div>

        <button type="submit" className="btn-gold flex items-center justify-center gap-2" disabled={phone.length !== 9 || busy}>
          {busy ? <Spinner /> : null}
          {busy ? 'Enviando…' : 'Enviar'}
        </button>
      </form>
    </Card>
  );
}
