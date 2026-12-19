'use client';

import { useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/client/api';
import type { ClientState } from '@/lib/types';
import { Card, Spinner, Title } from '@/components/ui/Card';
import { OtpInput } from '@/components/ui/OtpInput';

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
      // El input se deshabilita mientras verifica: al terminar devolvemos el foco
      // para que ella pueda corregir un dígito sin volver a tocar la pantalla.
      window.setTimeout(() => document.getElementById('gate-phone')?.focus(), 30);
    }
  }

  const showWrong = failedOnce && !netError;

  return (
    <Card>
      <Title>Para Silvana</Title>

      <p className="mx-auto mt-5 max-w-[22rem] text-balance text-center text-[0.95rem] leading-relaxed text-blush-200/80">
        Acceso exclusivo para Silvana. Si eres alguien más y la conoces, porfa hazle llegar esto sin hacer trampa 😎
      </p>

      <form onSubmit={onSubmit} className="mt-8" noValidate>
        <p className="text-balance text-center text-[0.95rem] font-medium leading-snug text-gold-300">
          Solo tú tienes la clave de acceso
        </p>
        <p className="mb-4 mt-1.5 text-balance text-center text-xs leading-snug text-blush-200/55">
          Si eres Silvana, sabes qué va aquí 😉
          <span className="mt-0.5 block text-blush-200/40">(es algo mío que tú tienes)</span>
        </p>

        <div ref={shakeRef}>
          <OtpInput
            id="gate-phone"
            label="Clave de acceso"
            value={phone}
            onChange={setPhone}
            disabled={busy}
            invalid={showWrong}
            autoFocus
          />
        </div>

        <div className="mt-4 min-h-[3.5rem] text-center" aria-live="polite">
          {!showWrong && !netError && phone.length === 0 && (
            <p className="mx-auto max-w-[17rem] animate-fade-in text-balance text-xs leading-relaxed text-gold-300/70">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="-mt-0.5 mr-1.5 inline-block h-3.5 w-3.5 align-middle"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
                <path d="M10.5 18.5h3" />
              </svg>
              Toca los casilleros y se abre el teclado numérico, como al marcar a alguien
            </p>
          )}
          {!showWrong && !netError && (
            <p className="animate-fade-in text-xs leading-snug text-blush-200/45">
              Toca cualquiera de los casilleros para empezar a escribir
            </p>
          )}
          {showWrong && (
            <p className="animate-fade-in text-sm text-blush-300">
              Mmm, ese no es. {attemptsLeft === 1 ? 'Te queda 1 intento' : `Te quedan ${attemptsLeft} intentos`}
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
