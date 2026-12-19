// Capa frontend del bloqueo: refleja el estado en localStorage para cerrar la
// interfaz al instante (sin esperar al servidor). La capa REAL es el servidor.

const KEY = 'sv_gate_v1';

export type LocalLock = { blocked: boolean; left: number | null };

export function readLock(): LocalLock {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { blocked: false, left: null };
    const parsed = JSON.parse(raw) as { left?: unknown };
    const left = typeof parsed.left === 'number' ? parsed.left : null;
    return { blocked: left !== null && left <= 0, left };
  } catch {
    return { blocked: false, left: null };
  }
}

export function writeLock(left: number): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ left, at: Date.now() }));
  } catch {
    /* modo privado / storage lleno: el servidor igual manda */
  }
}

export function clearLock(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}
