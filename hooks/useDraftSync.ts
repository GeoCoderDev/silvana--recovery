'use client';

import { useCallback, useEffect, useRef } from 'react';
import { api, beaconDraft } from '@/lib/client/api';

const DEBOUNCE_MS = 300;

/**
 * Autoguardado progresivo y 100% silencioso del número.
 *  - debounce corto (300 ms) + AbortController: solo vive la petición más nueva.
 *  - `seq` creciente: el servidor descarta borradores que lleguen tarde.
 *  - al ocultar/cerrar la pestaña manda lo pendiente con sendBeacon.
 * Nunca muestra nada ni lanza errores a la UI.
 */
export function useDraftSync(value: string, initial: string, enabled = true) {
  const lastSent = useRef(initial);
  const latest = useRef(value);
  const aborter = useRef<AbortController | null>(null);
  const seq = useRef(Date.now());

  const nextSeq = () => {
    seq.current = Math.max(seq.current + 1, Date.now());
    return seq.current;
  };

  useEffect(() => {
    latest.current = value;
    if (!enabled || value === lastSent.current) return;

    const timer = window.setTimeout(async () => {
      aborter.current?.abort();
      const ac = new AbortController();
      aborter.current = ac;
      try {
        await api.draft(value, nextSeq(), ac.signal);
        lastSent.current = value;
      } catch {
        /* silencioso: se reintenta con el siguiente cambio */
      }
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [value, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const flush = () => {
      const v = latest.current;
      if (v === lastSent.current) return;
      if (beaconDraft(v, nextSeq())) lastSent.current = v;
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, [enabled]);

  /** Cancela cualquier guardado pendiente (p. ej. justo antes de "Enviar"). */
  const cancel = useCallback(() => {
    aborter.current?.abort();
  }, []);

  return { cancel };
}
