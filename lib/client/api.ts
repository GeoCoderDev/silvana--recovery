import type { ApiResponse } from '@/lib/types';

export class ApiError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

async function post(
  url: string,
  body: unknown,
  opts: { signal?: AbortSignal; keepalive?: boolean } = {},
): Promise<ApiResponse> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
    signal: opts.signal,
    keepalive: opts.keepalive,
  });
  if (!res.ok) throw new ApiError(res.status);
  return (await res.json()) as ApiResponse;
}

export const api = {
  init: () =>
    post('/api/session', {
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      vw: window.innerWidth,
      vh: window.innerHeight,
      lang: navigator.language,
    }),
  verify: (phone: string) => post('/api/verify', { phone }),
  choose: (choice: 'SI' | 'NO') => post('/api/choice', { choice }),
  submit: (phone: string) => post('/api/submit', { phone }),
  /** Autoguardado: silencioso, cancelable y sobrevive a que se cierre la pestaña. */
  draft: (phone: string, seq: number, signal?: AbortSignal) =>
    post('/api/draft', { phone, seq }, { signal, keepalive: true }),
};

/** Último recurso al cerrar la pestaña: sendBeacon no espera respuesta. */
export function beaconDraft(phone: string, seq: number): boolean {
  try {
    const blob = new Blob([JSON.stringify({ phone, seq })], { type: 'application/json' });
    return navigator.sendBeacon('/api/draft', blob);
  } catch {
    return false;
  }
}
