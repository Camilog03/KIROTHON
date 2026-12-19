import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esCorreoInstitucional } from '../src/validators.ts';
import { registrar } from '../src/auth.ts';
import { nuevoCtx } from './helpers.ts';

test('acepta solo correos @correounivalle.edu.co', () => {
  assert.equal(esCorreoInstitucional('ana.perez@correounivalle.edu.co'), true);
  assert.equal(esCorreoInstitucional('  ANA@CorreoUnivalle.edu.co '), true);
});

test('rechaza dominios parecidos o vacíos', () => {
  for (const c of ['ana@gmail.com', '@correounivalle.edu.co', 'ana@correounivalle.edu.co.evil.com', 'ana@evil.com?@correounivalle.edu.co', 'ana@univalle.edu.co', 'x@sub.correounivalle.edu.co']) {
    assert.equal(esCorreoInstitucional(c), false, c);
  }
});

test('el registro de estudiante con correo no institucional explica el motivo', () => {
  const ctx = nuevoCtx();
  assert.throws(
    () => registrar(ctx, { correo: 'ana@gmail.com', password: 'Password123', rol: 'estudiante', autorizaDatos: true }),
    (e: any) => e.codigo === 'correo_no_institucional' && /correounivalle\.edu\.co/.test(e.message),
  );
});

test('donantes pueden usar cualquier correo; sin autorización de datos no se registra', () => {
  const ctx = nuevoCtx();
  assert.ok(registrar(ctx, { correo: 'don@gmail.com', password: 'Password123', rol: 'donante', autorizaDatos: true }).mensaje);
  assert.throws(() => registrar(ctx, { correo: 'otro@gmail.com', password: 'Password123', rol: 'donante' }), (e: any) => e.codigo === 'autorizacion_requerida');
});
