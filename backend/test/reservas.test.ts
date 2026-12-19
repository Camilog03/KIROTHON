import { test } from 'node:test';
import assert from 'node:assert/strict';
import { get, run } from '../src/db.ts';
import { cancelar, miReserva, reclamar, validar } from '../src/reservas.ts';
import { procesarTareas } from '../src/tareas.ts';
import { crearAliado, crearCupo, crearUsuario, nuevoCtx } from './helpers.ts';

const cod = (e: any) => e.codigo;
const disponibles = (ctx: any, id: string) => get(ctx, 'SELECT cantidad_disponible AS n FROM cupos WHERE id = ?', id)!.n;

test('concurrencia: con 1 cupo y 20 estudiantes solo uno reserva', async () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const cupo = crearCupo(ctx, aliado, { cantidad: 1 });
  const ests = Array.from({ length: 20 }, (_, i) => crearUsuario(ctx, 'estudiante', `e${i}@correounivalle.edu.co`));
  const res = await Promise.allSettled(ests.map(async (e) => reclamar(ctx, e, cupo)));
  assert.equal(res.filter((r) => r.status === 'fulfilled').length, 1);
  assert.ok(res.filter((r) => r.status === 'rejected').every((r: any) => r.reason.codigo === 'sin_cupos'));
  assert.equal(disponibles(ctx, cupo), 0);
});

test('con N cupos se reservan exactamente N y nunca queda negativo', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const cupo = crearCupo(ctx, aliado, { cantidad: 3 });
  let ok = 0;
  for (let i = 0; i < 10; i++) {
    try { reclamar(ctx, crearUsuario(ctx, 'estudiante', `e${i}@correounivalle.edu.co`), cupo); ok++; } catch (e: any) { assert.equal(cod(e), 'sin_cupos'); }
  }
  assert.equal(ok, 3);
});

test('límites: 1 reserva activa y 1 almuerzo por día (configurable)', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const a = crearCupo(ctx, aliado, { tipo: 'almuerzo' });
  const b = crearCupo(ctx, aliado, { tipo: 'almuerzo' });
  const r = crearCupo(ctx, aliado, { tipo: 'refrigerio' });
  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');

  const res = reclamar(ctx, est, a);
  assert.throws(() => reclamar(ctx, est, r), (e: any) => cod(e) === 'reserva_activa');
  assert.equal(disponibles(ctx, r), 5, 'un intento rechazado no consume cupo');

  cancelar(ctx, est, res.id);
  assert.equal(disponibles(ctx, a), 5, 'cancelar libera el cupo');
  const r2 = reclamar(ctx, est, a);
  validar(ctx, aliado, r2.codigoCorto);
  // ya usó su almuerzo del día
  assert.throws(() => reclamar(ctx, est, b), (e: any) => cod(e) === 'limite_diario');
  // pero el refrigerio es otro tipo
  assert.ok(reclamar(ctx, est, r).id);

  // el admin sube el límite a 2
  run(ctx, `UPDATE configuracion SET valor = 2 WHERE clave = 'limite_diario_almuerzo'`);
  const otro = crearUsuario(ctx, 'estudiante', 'o@correounivalle.edu.co');
  validar(ctx, aliado, reclamar(ctx, otro, a).codigoCorto);
  assert.ok(reclamar(ctx, otro, b).id);
});

test('el límite diario se reinicia al día siguiente (hora de Colombia)', () => {
  const ctx = nuevoCtx('2025-03-10T15:00:00.000Z');
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');
  validar(ctx, aliado, reclamar(ctx, est, crearCupo(ctx, aliado)).codigoCorto);
  ctx.avanzar(24 * 60);
  assert.ok(reclamar(ctx, est, crearCupo(ctx, aliado)).id);
});

test('expiración: la reserva vence, libera el cupo y no se puede validar', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const cupo = crearCupo(ctx, aliado, { cantidad: 1, finMin: 60 });
  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');
  const res = reclamar(ctx, est, cupo);
  assert.equal(disponibles(ctx, cupo), 0);
  ctx.avanzar(61);
  // aun sin correr la tarea, el QR vencido se rechaza
  assert.equal(validar(ctx, aliado, res.qr).motivo, 'vencido');
  const r = procesarTareas(ctx);
  assert.equal(r.vencidas, 1);
  assert.equal(disponibles(ctx, cupo), 1);
  assert.equal(miReserva(ctx, est).reserva, null);
  assert.equal(procesarTareas(ctx).vencidas, 0, 'no libera dos veces');
  assert.throws(() => reclamar(ctx, est, cupo), (e: any) => cod(e) === 'cupo_vencido');
});

test('aviso 1 hora antes y recordatorio tras 3 reservas no recogidas', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');
  const correos = () => (ctx.db.prepare('SELECT asunto FROM outbox').all() as any[]).map((c) => c.asunto);

  reclamar(ctx, est, crearCupo(ctx, aliado, { finMin: 120 }));
  ctx.avanzar(70);
  assert.equal(procesarTareas(ctx).avisos, 1);
  assert.equal(procesarTareas(ctx).avisos, 0, 'avisa una sola vez');

  let recordatorios = 0;
  for (let i = 0; i < 3; i++) {
    ctx.avanzar(120);
    recordatorios += procesarTareas(ctx).recordatorios; // vence la reserva i+1
    reclamar(ctx, est, crearCupo(ctx, aliado, { finMin: 30 }));
  }
  assert.equal(recordatorios, 1, 'se envía al vencer la tercera');
  assert.ok(correos().includes('Un recordatorio amable'));
  // no se bloquea a nadie (primero vence la cuarta reserva)
  ctx.avanzar(60);
  procesarTareas(ctx);
  assert.ok(reclamar(ctx, est, crearCupo(ctx, aliado)).id);
  // y no se repite en el mismo mes
  ctx.avanzar(24 * 60);
  procesarTareas(ctx);
  assert.equal(correos().filter((a) => a === 'Un recordatorio amable').length, 1);
});

test('validación de QR: válido una sola vez, sin datos personales', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const est = crearUsuario(ctx, 'estudiante', 'secreto@correounivalle.edu.co');
  const res = reclamar(ctx, est, crearCupo(ctx, aliado));
  const out = validar(ctx, aliado, res.qr);
  assert.deepEqual(out, { valido: true, motivo: 'valido', mensaje: '✅ Válido: 1 almuerzo' });
  assert.doesNotMatch(JSON.stringify(out), new RegExp(`${est}|secreto`));
  assert.equal(validar(ctx, aliado, res.qr).motivo, 'usado');
  assert.equal(validar(ctx, aliado, res.codigoCorto.toLowerCase()).motivo, 'usado');
  // el registro de entregas no guarda al estudiante
  const entrega = get(ctx, 'SELECT * FROM entregas WHERE reserva_id = ?', res.id)!;
  assert.ok(!Object.values(entrega).includes(est));
});

test('validación: QR falsificado, código inexistente, cancelado y de otra cafetería', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const { id: otra } = crearAliado(ctx, 'Otra');
  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');
  const res = reclamar(ctx, est, crearCupo(ctx, aliado));

  const falso = res.qr.slice(0, -3) + (res.qr.endsWith('AAA') ? 'BBB' : 'AAA');
  assert.equal(validar(ctx, aliado, falso).motivo, 'no_existe');
  assert.equal(validar(ctx, aliado, 'ZZZZZZ').motivo, 'no_existe');
  assert.equal(validar(ctx, aliado, 'PSU1.' + crypto.randomUUID() + '.' + 'A'.repeat(43)).motivo, 'no_existe');
  assert.equal(validar(ctx, aliado, 42).motivo, 'no_existe');
  assert.equal(validar(ctx, otra, res.qr).motivo, 'otra_cafeteria');
  assert.equal(get(ctx, 'SELECT estado FROM reservas WHERE id = ?', res.id)!.estado, 'activa', 'los intentos fallidos no consumen la reserva');

  cancelar(ctx, est, res.id);
  assert.equal(validar(ctx, aliado, res.qr).motivo, 'cancelado');
});

test('un estudiante no puede cancelar la reserva de otro', () => {
  const ctx = nuevoCtx();
  const { id: aliado } = crearAliado(ctx, 'Sazon');
  const a = crearUsuario(ctx, 'estudiante', 'a@correounivalle.edu.co');
  const b = crearUsuario(ctx, 'estudiante', 'b@correounivalle.edu.co');
  const res = reclamar(ctx, a, crearCupo(ctx, aliado));
  assert.throws(() => cancelar(ctx, b, res.id), (e: any) => cod(e) === 'reserva_no_encontrada');
});

test('no se puede reclamar en cafeterías no aprobadas', () => {
  const ctx = nuevoCtx();
  const { id } = crearAliado(ctx, 'Pendiente', 'pendiente');
  const est = crearUsuario(ctx, 'estudiante', 'e@correounivalle.edu.co');
  assert.throws(() => reclamar(ctx, est, crearCupo(ctx, id)), (e: any) => cod(e) === 'cupo_no_encontrado');
});
