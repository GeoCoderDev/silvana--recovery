import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hammingDistance, isCloseEnough } from '../lib/server/hamming';
import { sanitizePhoneInput } from '../lib/phone';
import { packChoice, packSid, unpackChoice, unpackSid } from '../lib/server/signing';

const T = '961863783';

test('hamming: exacto y hasta 2 dígitos distintos son válidos', () => {
  assert.equal(hammingDistance(T, T), 0);
  assert.ok(isCloseEnough('961861783', T)); // 1 dígito
  assert.ok(isCloseEnough('961863781', T)); // 1 dígito
  assert.ok(isCloseEnough('961861781', T)); // 2 dígitos
  assert.ok(isCloseEnough('061863780', T)); // 2 dígitos (extremos)
});

test('hamming: 3 o más dígitos distintos se rechazan', () => {
  assert.ok(!isCloseEnough('061861780', T)); // 3 dígitos
  assert.ok(!isCloseEnough('000000000', T));
  assert.equal(hammingDistance('12345', T), Infinity); // longitud distinta
});

test('hamming: es posicional (un dígito movido cuenta como cambio)', () => {
  assert.equal(hammingDistance('691863783', T), 2); // 96 -> 69
  assert.equal(hammingDistance('619863783', T), 3); // 9->6, 6->1, 1->9
});

test('sanitizePhoneInput limpia, quita +51 y recorta', () => {
  assert.equal(sanitizePhoneInput('96a1-86 3'), '961863');
  assert.equal(sanitizePhoneInput('+51 961 863 783'), '961863783');
  assert.equal(sanitizePhoneInput('9618637831234'), '961863783');
});

test('cookies firmadas: ida y vuelta, y manipulación detectada', () => {
  const secret = 'x'.repeat(40);
  const sid = packSid(secret, 'abc123');
  assert.equal(unpackSid(secret, sid), 'abc123');
  assert.equal(unpackSid(secret, 'abc999' + sid.slice(6)), null);
  assert.equal(unpackSid('otro-secreto-' + 'y'.repeat(30), sid), null);
  assert.equal(unpackSid(secret, undefined), null);

  const c = packChoice(secret, 'abc123', 'SI');
  assert.deepEqual(unpackChoice(secret, c), { sessionId: 'abc123', choice: 'SI' });
  // cambiar SI -> NO invalida la firma
  assert.equal(unpackChoice(secret, c.replace('.SI.', '.NO.')), null);
});

import { isValidAdmin, keysMatch, packAdmin } from '../lib/server/signing';

test('sesión admin: válida, expirada, manipulada y clave rotada', () => {
  const secret = 's'.repeat(40);
  const now = 1_000_000;
  const tok = packAdmin(secret, 'mi-clave', now + 5_000);
  assert.ok(isValidAdmin(secret, 'mi-clave', tok, now));
  assert.ok(!isValidAdmin(secret, 'mi-clave', tok, now + 6_000)); // expirada
  assert.ok(!isValidAdmin(secret, 'otra-clave', tok, now)); // clave rotada
  assert.ok(!isValidAdmin(secret, 'mi-clave', '9999999999999.' + tok.split('.')[1], now)); // exp alterada
  assert.ok(!isValidAdmin(secret, 'mi-clave', undefined, now));
});

test('keysMatch: iguales sí, distintas (aun con distinto largo) no', () => {
  assert.ok(keysMatch('abc123', 'abc123'));
  assert.ok(!keysMatch('abc123', 'abc124'));
  assert.ok(!keysMatch('abc', 'abc123'));
});
