// Utilidades de teléfono puras (sin secretos) usables en cliente y servidor.

/**
 * Limpia lo que escribe/pega la usuaria: deja solo dígitos, quita el prefijo
 * +51 si pegó un número completo y recorta a 9 dígitos.
 */
export function sanitizePhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 9 && digits.startsWith('51')) digits = digits.slice(2);
  return digits.slice(0, 9);
}
