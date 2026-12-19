import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registrar } from '../src/auth.ts';
import { all } from '../src/db.ts';
import { platos } from '../src/validators.ts';
import { nuevoCtx } from './helpers.ts';

const SRC = new URL('../src/', import.meta.url);

test('lenguaje digno: ningún texto del backend usa palabras que estigmatizan', () => {
  for (const archivo of readdirSync(SRC).filter((f) => f.endsWith('.ts'))) {
    const texto = readFileSync(new URL(archivo, SRC), 'utf8');
    assert.doesNotMatch(texto, /\b(pobres?|necesitad[oa]s?|caridad)\b/i, `${archivo} usa una palabra prohibida`);
    assert.doesNotMatch(texto, /cupo\(s\)/, `${archivo} usa "cupo(s)" en un texto para personas`);
  }
});

test('platos(): singular y plural', () => {
  assert.equal(platos(1, 'almuerzo'), '1 almuerzo');
  assert.equal(platos(5, 'desayuno'), '5 desayunos');
});

test('el correo de verificación es cálido y recuerda que se puede ignorar', () => {
  const ctx = nuevoCtx();
  const { codigoDev } = registrar(ctx, { correo: 'ana@gmail.com', password: 'Password123', rol: 'donante', autorizaDatos: true }) as { codigoDev: string };
  const [correo] = all(ctx, 'SELECT * FROM outbox');
  assert.match(correo!.cuerpo, new RegExp(codigoDev));
  assert.match(correo!.cuerpo, /¡Hola!/);
  assert.match(correo!.cuerpo, /ignorar este mensaje/);
});
