import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// Firma/verificación de cookies con HMAC-SHA256. Sin dependencias de entorno
// para poder testearlo de forma aislada.

function mac(secret: string, scope: string, value: string): string {
  return createHmac('sha256', secret).update(`${scope}:${value}`).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function packSid(secret: string, sessionId: string): string {
  return `${sessionId}.${mac(secret, 'sid', sessionId)}`;
}

export function unpackSid(secret: string, raw: string | undefined): string | null {
  if (!raw) return null;
  const idx = raw.lastIndexOf('.');
  if (idx <= 0) return null;
  const id = raw.slice(0, idx);
  const sig = raw.slice(idx + 1);
  return safeEqual(sig, mac(secret, 'sid', id)) ? id : null;
}

export type ChoiceCookie = { sessionId: string; choice: 'SI' | 'NO' };

export function packChoice(secret: string, sessionId: string, choice: 'SI' | 'NO'): string {
  return `${sessionId}.${choice}.${mac(secret, 'choice', `${sessionId}:${choice}`)}`;
}

export function unpackChoice(secret: string, raw: string | undefined): ChoiceCookie | null {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  const [sessionId, choice, sig] = parts;
  if (choice !== 'SI' && choice !== 'NO') return null;
  if (!safeEqual(sig, mac(secret, 'choice', `${sessionId}:${choice}`))) return null;
  return { sessionId, choice };
}

// ---- Sesión del visualizador (admin) ----------------------------------------
// El token lleva la expiración y está firmado con SESSION_SECRET + huella de la
// clave: si cambias CLAVE_VISUALIZACION, todas las sesiones abiertas se invalidan.

const keyFingerprint = (key: string) => createHash('sha256').update(key).digest('hex').slice(0, 16);

export function packAdmin(secret: string, key: string, expiresAtMs: number): string {
  const v = String(expiresAtMs);
  return `${v}.${mac(secret, 'admin', `${v}:${keyFingerprint(key)}`)}`;
}

export function isValidAdmin(
  secret: string,
  key: string,
  raw: string | undefined,
  now: number = Date.now(),
): boolean {
  if (!raw) return false;
  const idx = raw.indexOf('.');
  if (idx <= 0) return false;
  const v = raw.slice(0, idx);
  const exp = Number(v);
  if (!Number.isFinite(exp) || exp <= now) return false;
  return safeEqual(raw.slice(idx + 1), mac(secret, 'admin', `${v}:${keyFingerprint(key)}`));
}

/** Comparación de claves en tiempo constante (compara hashes del mismo largo). */
export function keysMatch(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}
