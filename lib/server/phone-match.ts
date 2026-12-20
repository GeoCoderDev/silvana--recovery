/**
 * Modelo de "errores plausibles" al anotar un número escrito en 3 bloques de 3
 * dígitos (ej. 961 863 783). Un intento es válido si, a partir del número real:
 *
 *  1. Cambió dígitos sueltos o intercambió dos dígitos vecinos, con un
 *     presupuesto total de hasta 2 cambios (cada sustitución o cada
 *     intercambio de vecinos cuenta 1), O
 *  2. Armó el número con los MISMOS bloques en otro orden o repetidos
 *     (ej. 961 783 863, 783 961 863, 961 961 783) y además tiene hasta 2
 *     cambios de dígitos sobre eso (ej. 983 783 863).
 *
 * Todo ocurre en el servidor; el cliente solo recibe "acertó / no acertó".
 */

export const MAX_COST = 2;
export const BLOCK_SIZE = 3;

export type MatchKind = 'exact' | 'typo' | 'blocks' | 'none';
export type MatchResult = { ok: boolean; cost: number; kind: MatchKind };

/**
 * Costo mínimo para convertir `a` en `b` (mismo largo) con sustituciones y
 * intercambios de dígitos vecinos, cada uno de costo 1.
 */
export function editCost(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY;
  const n = a.length;
  const d: number[] = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    let best = d[i - 1] + (a[i - 1] !== b[i - 1] ? 1 : 0);
    if (i >= 2 && a[i - 1] === b[i - 2] && a[i - 2] === b[i - 1] && a[i - 1] !== a[i - 2]) {
      best = Math.min(best, d[i - 2] + 1);
    }
    d[i] = best;
  }
  return d[n];
}

export function blocksOf(target: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < target.length; i += BLOCK_SIZE) out.push(target.slice(i, i + BLOCK_SIZE));
  return out;
}

/** Todas las formas de armar el número eligiendo, por posición, cualquiera de los bloques reales. */
export function blockCombinations(target: string): string[] {
  const blocks = blocksOf(target);
  let combos: string[] = [''];
  for (let i = 0; i < blocks.length; i++) {
    combos = combos.flatMap((prefix) => blocks.map((b) => prefix + b));
  }
  return [...new Set(combos)];
}

export function matchPhone(candidate: string, target: string): MatchResult {
  const direct = editCost(candidate, target);
  if (direct === 0) return { ok: true, cost: 0, kind: 'exact' };
  if (direct <= MAX_COST) return { ok: true, cost: direct, kind: 'typo' };

  let viaBlocks = Number.POSITIVE_INFINITY;
  for (const combo of blockCombinations(target)) {
    viaBlocks = Math.min(viaBlocks, editCost(candidate, combo));
  }
  if (viaBlocks <= MAX_COST) return { ok: true, cost: viaBlocks, kind: 'blocks' };

  return { ok: false, cost: Math.min(direct, viaBlocks, 99), kind: 'none' };
}
