/**
 * Distancia de Hamming entre dos cadenas de igual longitud:
 * cantidad de posiciones donde los caracteres difieren.
 * Si las longitudes no coinciden devuelve Infinity.
 */
export function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
  }
  return diff;
}

/** Máximo de dígitos distintos tolerados (misma posición). */
export const MAX_HAMMING_DISTANCE = 2;

export function isCloseEnough(candidate: string, target: string): boolean {
  return hammingDistance(candidate, target) <= MAX_HAMMING_DISTANCE;
}
