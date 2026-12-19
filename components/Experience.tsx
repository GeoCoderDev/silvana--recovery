'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client/api';
import { clearLock, readLock, writeLock } from '@/lib/client/lock';
import type { ClientState } from '@/lib/types';
import { Backdrop } from '@/components/ui/Backdrop';
import { Card } from '@/components/ui/Card';
import { BlockedScreen } from '@/components/screens/BlockedScreen';
import { DoneScreen } from '@/components/screens/DoneScreen';
import { GateScreen } from '@/components/screens/GateScreen';
import { MessageScreen } from '@/components/screens/MessageScreen';
import { QuestionScreen } from '@/components/screens/QuestionScreen';

type View = ClientState | { stage: 'loading' } | { stage: 'error' };

export function Experience() {
  const [view, setView] = useState<View>({ stage: 'loading' });
  const booted = useRef(false);

  // Cada estado que llega del servidor se refleja también en localStorage.
  const applyState = useCallback((s: ClientState) => {
    if (s.stage === 'blocked') writeLock(0);
    else if (s.stage === 'gate') writeLock(s.attemptsLeft);
    else clearLock(); // ya pasó el acceso: no hay nada que bloquear
    setView(s);
  }, []);

  const boot = useCallback(async () => {
    const local = readLock();
    // Capa frontend: si este navegador ya agotó los intentos, cerramos al instante.
    if (local.blocked) setView({ stage: 'blocked' });

    try {
      const r = await api.init();
      if (local.blocked && r.state.stage === 'gate') return; // el bloqueo local manda
      applyState(r.state);
    } catch {
      if (!local.blocked) setView({ stage: 'error' });
    }
  }, [applyState]);

  useEffect(() => {
    if (booted.current) return; // evita doble PAGE_OPENED con StrictMode en dev
    booted.current = true;
    void boot();
  }, [boot]);

  function retry() {
    setView({ stage: 'loading' });
    void boot();
  }

  return (
    <>
      <Backdrop />
      <main className="relative z-10 flex min-h-dvh items-center justify-center px-5 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
        {view.stage === 'loading' && (
          <div aria-label="Cargando" role="status" className="animate-beat text-4xl text-blush-300/80">
            ♥
          </div>
        )}

        {view.stage === 'error' && (
          <Card>
            <p className="text-center text-[0.98rem] leading-relaxed text-blush-200/85">
              Se me cruzó un cable 🙈 Intenta de nuevo.
            </p>
            <button type="button" className="btn-gold mt-6" onClick={retry}>
              Reintentar
            </button>
          </Card>
        )}

        {view.stage === 'blocked' && <BlockedScreen />}

        {view.stage === 'gate' && <GateScreen attemptsLeft={view.attemptsLeft} onState={applyState} />}

        {view.stage === 'question' && (
          <QuestionScreen lead={view.lead} question={view.question} onState={applyState} />
        )}

        {view.stage === 'message' && (
          <MessageScreen message={view.message} draft={view.draft} onState={applyState} />
        )}

        {view.stage === 'done' && <DoneScreen />}
      </main>
    </>
  );
}
