'use client';

import { useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/client/api';
import type { ClientState } from '@/lib/types';
import { Card, Spinner, Title } from '@/components/ui/Card';
import { PhoneInput } from '@/components/ui/PhoneInput';

type Props = { attemptsLeft: number; onState: (s: ClientState) => void };

export function GateScreen({ attemptsLeft, onState }: Props) {
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [failedOnce, setFailedOnce] = useState(false);
  const [netError, setNetError] = useState(false);
  const shakeRef = useRef<HTMLDivElement>(null);

  // Reinicia la animación sin remontar el input (así el teclado del celular no se cierra).
  function shake() {
    const el = shakeRef.current;
    if (!el) return;
    el.classList.remove('animate-shake');
    void el.offsetWidth;
    el.classList.add('animate-shake');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phone.length !== 9 || busy) return;
    setBusy(true);
    setNetError(false);
    try {
      const r = await api.verify(phone);
      if (r.flash === 'wrong') {
        setFailedOnce(true);
        shake();
      }
      onState(r.state);
    } catch {
      setNetError(true);
    } finally {
      setBusy(false);
    }
  }

  const showWrong = failedOnce && !netError;

  return (
    <Card>
      <Title>Para Silvana</Title>

      <p className="mx-auto mt-5 max-w-[22rem] text-balance text-center text-[0.95rem] leading-relaxed text-blush-200/80">
        Acceso exclusivo para Silvana. Si eres su compañero/a, porfa hazle llegar esto sin hacer trampa 😁
      </p>

      <form onSubmit={onSubmit} className="mt-8" noValidate>
        <p className="mb-3 text-center text-xs uppercase tracking-[0.28em] text-gold-300/80">
          Tu número de celular
        </p>

        <div ref={shakeRef}>
          <PhoneInput
            id="gate-phone"
            label="Tu número de celular (9 dígitos)"
            value={phone}
            onChange={setPhone}
            disabled={busy}
            invalid={showWrong}
            autoFocus
          />
        </div>

        <div className="mt-3 min-h-[2.75rem] text-center" aria-live="polite">
          {showWrong && (
            <p className="animate-fade-in text-sm text-blush-300">
              Mmm, ese no es. {attemptsLeft === 1 ? 'Te queda 1 intento' : `Te quedan ${attemptsLeft} intentos`} 🙈
            </p>
          )}
          {netError && (
            <p className="animate-fade-in text-sm text-blush-300">
              Se cortó la conexión un momento. Inténtalo otra vez.
            </p>
          )}
        </div>

        <button type="submit" className="btn-gold mt-2 flex items-center justify-center gap-2" disabled={phone.length !== 9 || busy}>
          {busy ? <Spinner /> : null}
          {busy ? 'Verificando…' : 'Verificar'}
        </button>
      </form>
    </Card>
  );
}
