'use client';

import { useState } from 'react';
import { api } from '@/lib/client/api';
import type { ChoiceValue, ClientState } from '@/lib/types';
import { Card } from '@/components/ui/Card';

type Props = { lead: string; question: string; onState: (s: ClientState) => void };

export function QuestionScreen({ lead, question, onState }: Props) {
  const [picked, setPicked] = useState<ChoiceValue | null>(null);
  const [error, setError] = useState(false);

  async function choose(choice: ChoiceValue) {
    if (picked) return;
    setPicked(choice);
    setError(false);
    try {
      const r = await api.choose(choice);
      onState(r.state);
    } catch {
      setPicked(null);
      setError(true);
    }
  }

  return (
    <Card>
      <p className="text-balance text-center text-[0.95rem] leading-relaxed text-blush-200/80">{lead}</p>

      <h1 className="mt-5 text-balance text-center font-display text-[1.85rem] font-semibold italic leading-snug text-blush-50 sm:text-[2.1rem]">
        {question}
      </h1>

      <div className="mt-9 grid grid-cols-2 gap-3">
        <button
          type="button"
          className="btn-rose"
          disabled={picked !== null}
          data-dim={picked === 'NO'}
          onClick={() => choose('SI')}
        >
          Sí
        </button>
        <button
          type="button"
          className="btn-rose"
          disabled={picked !== null}
          data-dim={picked === 'SI'}
          onClick={() => choose('NO')}
        >
          No
        </button>
      </div>

      <p className="mt-5 min-h-[1.25rem] text-center text-sm text-blush-300" aria-live="polite">
        {error ? 'No pude registrar tu respuesta. Inténtalo de nuevo 🙈' : ''}
      </p>
    </Card>
  );
}
