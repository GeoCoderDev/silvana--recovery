import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockCombinations, editCost, matchPhone } from '../lib/server/phone-match';

const T = '961863783';

test('las 5 variaciones pedidas se aceptan', () => {
  for (const v of ['983783863', '961863783', '963863783', '961783863', '961861783']) {
    assert.ok(matchPhone(v, T).ok, `debía aceptar ${v}`);
  }
});

test('tipos de acierto', () => {
  assert.equal(matchPhone('961863783', T).kind, 'exact');
  assert.equal(matchPhone('963863783', T).kind, 'typo');
  assert.equal(matchPhone('961861781', T).kind, 'typo'); // 2 dígitos
  assert.equal(matchPhone('961783863', T).kind, 'blocks'); // bloques 2 y 3 intercambiados
  assert.equal(matchPhone('983783863', T).kind, 'blocks'); // + 2 dígitos en el bloque 1
});

test('otros errores plausibles de bloques', () => {
  for (const v of [
    '783961863', '863961783', '783863961', '863783961', // permutaciones
    '961961783', '961863863', '783863783', // bloque repetido
    '961783861', // permutación + 1 dígito
    '916863783', '961836783', // dígitos vecinos intercambiados
  ]) {
    assert.ok(matchPhone(v, T).ok, `debía aceptar ${v}`);
  }
});

test('cosas que NO deben pasar', () => {
  for (const v of ['000000000', '123456789', '111111111', '961000000', '999999999', '983783000', '12345678']) {
    assert.ok(!matchPhone(v, T).ok, `debía rechazar ${v}`);
  }
});

test('editCost: sustitución y vecinos cuentan 1', () => {
  assert.equal(editCost('ab', 'ba'), 1);
  assert.equal(editCost('abc', 'acb'), 1);
  assert.equal(editCost('aaa', 'aaa'), 0);
  assert.equal(editCost('abcd', 'badc'), 2);
});

test('la zona aceptada sigue siendo diminuta (adivinar a ciegas es inviable)', () => {
  // Enumera todo lo aceptado: combos de bloques + hasta 2 ediciones (sustituir o intercambiar vecinos).
  const ops = (s: string): string[] => {
    const out: string[] = [];
    for (let i = 0; i < s.length; i++)
      for (let d = 0; d <= 9; d++) if (String(d) !== s[i]) out.push(s.slice(0, i) + d + s.slice(i + 1));
    for (let i = 0; i + 1 < s.length; i++)
      out.push(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2));
    return out;
  };
  let layer = new Set(blockCombinations(T));
  const all = new Set(layer);
  for (let step = 0; step < 2; step++) {
    const next = new Set<string>();
    for (const s of layer) for (const n of ops(s)) if (!all.has(n)) next.add(n);
    next.forEach((n) => all.add(n));
    layer = next;
  }
  const share = all.size / 1e9;
  console.log(`aceptados: ${all.size} de 1.000.000.000 (${(share * 100).toFixed(4)} %)`);
  assert.ok(share < 0.0005); // < 0,05 %
  // el enumerado coincide con el matcher en una muestra
  let i = 0;
  for (const s of all) { if (i++ % 997 === 0) assert.ok(matchPhone(s, T).ok, s); }
});
