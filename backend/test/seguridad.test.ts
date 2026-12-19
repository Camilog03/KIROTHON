import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarQr, codigoCorto, firmarJwt, firmaQr, firmasIguales, hashPassword, leerQr, verificarJwt, verificarPassword } from '../src/security.ts';

test('contraseñas: hash verifica y no revela el texto', () => {
  const h = hashPassword('Secreta123');
  assert.ok(verificarPassword('Secreta123', h));
  assert.ok(!verificarPassword('otra', h));
  assert.ok(!h.includes('Secreta123'));
});

test('JWT: válido, manipulado y vencido', () => {
  const ahora = Date.now();
  const t = firmarJwt({ sub: 'u1', rol: 'admin', exp: Math.floor(ahora / 1000) + 60 }, 's');
  assert.equal(verificarJwt(t, 's', ahora)?.rol, 'admin');
  assert.equal(verificarJwt(t, 'otro-secreto', ahora), null);
  const [h, p, f] = t.split('.');
  const falso = Buffer.from(JSON.stringify({ sub: 'u1', rol: 'estudiante', exp: 9999999999 })).toString('base64url');
  assert.equal(verificarJwt(`${h}.${falso}.${f}`, 's', ahora), null);
  assert.equal(verificarJwt(t, 's', ahora + 120_000), null);
});

test('QR: la firma depende de reserva, cupo y expiración', () => {
  const id = crypto.randomUUID();
  const f = firmaQr('k', id, 'cupo', '2025-01-01T00:00:00Z');
  assert.ok(firmasIguales(f, firmaQr('k', id, 'cupo', '2025-01-01T00:00:00Z')));
  assert.ok(!firmasIguales(f, firmaQr('k', id, 'cupo', '2025-01-02T00:00:00Z')));
  assert.ok(!firmasIguales(f, firmaQr('otra', id, 'cupo', '2025-01-01T00:00:00Z')));
  assert.deepEqual(leerQr(armarQr(id, f)), { reservaId: id, firma: f });
  assert.equal(leerQr('PSU1.basura'), null);
});

test('código corto: 6 caracteres sin ambiguos', () => {
  for (let i = 0; i < 200; i++) assert.match(codigoCorto(), /^[A-HJKMNP-Z2-9]{6}$/);
});
