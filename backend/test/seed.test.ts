import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadisticas, impacto } from '../src/admin.ts';
import { login } from '../src/auth.ts';
import { all, get } from '../src/db.ts';
import { CORREO_HISTORIAL, PASSWORD_DEMO, sembrar } from '../src/seed.ts';
import { diaLocal } from '../src/time.ts';
import { nuevoCtx } from './helpers.ts';

/** "HH:MM" en hora de Colombia de un instante ISO. */
const hhmm = (iso: string) => new Date(Date.parse(iso) - 5 * 3600_000).toISOString().slice(11, 16);
const vigentes = (ctx: ReturnType<typeof nuevoCtx>) =>
  all(ctx, 'SELECT * FROM cupos WHERE fecha >= ?', diaLocal(ctx.now()));

// 11:00Z = 6:00 a.m. en Colombia; 18:00Z = 1:00 p.m.; 01:00Z (día siguiente) = 8:00 p.m.
for (const [nombre, utc, esperaManana] of [['6:00 a.m.', '2025-03-10T11:00:00Z', false], ['1:00 p.m.', '2025-03-10T18:00:00Z', null], ['8:00 p.m.', '2025-03-11T01:00:00Z', true]] as const) {
  test(`seed normal a las ${nombre}: horarios lógicos y todos los cupos vigentes`, () => {
    const ctx = nuevoCtx(utc);
    sembrar(ctx);
    const cupos = vigentes(ctx);
    assert.equal(cupos.length, 5);
    const permitidos = new Set(['07:00-09:30', '12:00-14:30', '15:00-17:00', '16:00-17:30']);
    for (const c of cupos) {
      assert.ok(permitidos.has(`${hhmm(c.inicio)}-${hhmm(c.fin)}`), `${c.tipo} ${c.inicio} ${c.fin}`);
      assert.ok(c.fin > ctx.now().toISOString(), 'el cupo debe seguir vigente');
    }
    const hoy = diaLocal(ctx.now());
    if (esperaManana === false) assert.ok(cupos.every((c) => c.fecha === hoy));
    if (esperaManana === true) assert.ok(cupos.every((c) => c.fecha > hoy));
    if (esperaManana === null) {
      // 1 p.m.: el desayuno (hasta 9:30) y el refrigerio de mañana, no el de hoy a las 3
      const desayuno = cupos.find((c) => c.tipo === 'desayuno')!;
      assert.ok(desayuno.fecha > hoy, 'el desayuno ya pasó: queda para mañana');
      assert.equal(cupos.find((c) => c.tipo === 'refrigerio')!.fecha, hoy);
    }
  });
}

test('seed --demo: todos los cupos vigentes de la hora redondeada a 4 horas después', () => {
  const ctx = nuevoCtx('2025-03-10T19:23:00Z'); // 2:23 p.m. en Colombia
  sembrar(ctx, { demo: true });
  const cupos = vigentes(ctx);
  assert.equal(cupos.length, 5);
  for (const c of cupos) {
    assert.equal(hhmm(c.inicio), '14:00');
    assert.equal(hhmm(c.fin), '18:00');
    assert.ok(c.inicio <= ctx.now().toISOString() && c.fin > ctx.now().toISOString());
  }
});

test('historial: 30 días de cifras con sentido y sin estudiantes reales', () => {
  const ctx = nuevoCtx('2025-03-20T15:00:00Z'); // jueves
  sembrar(ctx);
  const s = estadisticas(ctx);
  assert.equal(s.datosDemo, true);
  assert.ok(s.entregadosPorDia.length >= 20, 'hay entregas en la mayoría de los días');
  assert.ok(s.entregadosMes > 50 && s.entregadosSemana > 10);
  assert.ok(s.cuposDonados > 100 && s.cuposDonadosUsados > 50);
  assert.ok(s.cuposDonadosUsados <= s.cuposDonados, 'no se usan más cupos de los que se donaron');
  assert.ok(s.cuposVencidosSinUsar > 0);
  assert.ok(s.demandaPorHora.length >= 8 && s.cafeteriasMasActivas.length === 2);
  assert.ok(impacto(ctx).platosEntregadosMes > 50);
  assert.equal(s.entregadosHoy, 0, 'el historial no incluye el día de hoy');

  // todo el historial pertenece a UNA cuenta sintética inactiva
  const dueños = all(ctx, 'SELECT DISTINCT estudiante_id FROM reservas');
  assert.equal(dueños.length, 1);
  const cuenta = get(ctx, 'SELECT * FROM usuarios WHERE id = ?', dueños[0]!.estudiante_id)!;
  assert.equal(cuenta.correo, CORREO_HISTORIAL);
  assert.equal(cuenta.estado, 'inactivo');
  assert.equal(get(ctx, `SELECT COUNT(*) AS n FROM usuarios WHERE estado = 'inactivo'`)!.n, 2, 'solo 2 cuentas sintéticas: estudiante y donante');
  assert.throws(() => login(ctx, { correo: CORREO_HISTORIAL, password: PASSWORD_DEMO }), (e: any) => e.status === 401 || e.status === 403);
  // el seed es repetible: mismos números en cada ejecución
  const otro = nuevoCtx('2025-03-20T15:00:00Z');
  sembrar(otro);
  assert.equal(estadisticas(otro).entregadosMes, s.entregadosMes);
});

test('datosDemo es falso en una base sin seed', () => {
  assert.equal(estadisticas(nuevoCtx()).datosDemo, false);
});

test('el historial se puede omitir', () => {
  const ctx = nuevoCtx();
  sembrar(ctx, { historial: false });
  assert.equal(estadisticas(ctx).entregadosMes, 0);
});
