import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impacto } from '../src/admin.ts';
import { run } from '../src/db.ts';
import { reclamar, validar } from '../src/reservas.ts';
import { crearAliado, crearCupo, crearUsuario, nuevoCtx } from './helpers.ts';

test('impacto: cuenta solo las entregas del mes y las cafeterías aprobadas', () => {
  const ctx = nuevoCtx('2025-03-10T15:00:00.000Z');
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  crearAliado(ctx, 'Pendiente', 'pendiente');
  assert.deepEqual(impacto(ctx), { platosEntregadosMes: 0, cafeteriasAliadas: 1 });

  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');
  validar(ctx, aliado, reclamar(ctx, est, crearCupo(ctx, aliado)).codigoCorto);
  // entregas de otro mes no cuentan; el borde del mes se evalúa en hora de Colombia
  const cupo = crearCupo(ctx, aliado);
  const ins = (fecha: string) => run(ctx, 'INSERT INTO entregas (reserva_id, cupo_id, aliado_id, tipo, fecha) VALUES (?, ?, ?, ?, ?)', crypto.randomUUID(), cupo, aliado, 'almuerzo', fecha);
  ins('2025-02-28T23:00:00.000Z');  // febrero
  ins('2025-03-01T04:59:59.000Z');  // 28-feb 11:59 p.m. en Colombia: febrero
  ins('2025-03-01T05:00:00.000Z');  // 1-mar 12:00 a.m. en Colombia: marzo
  ins('2025-04-01T04:59:59.000Z');  // 31-mar 11:59 p.m. en Colombia: marzo
  ins('2025-04-01T05:00:00.000Z');  // abril
  assert.equal(impacto(ctx).platosEntregadosMes, 3);
});
