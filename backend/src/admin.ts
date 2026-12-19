import { all, get, limites, run, type Ctx } from './db.ts';
import { HttpError } from './errors.ts';
import { enviarCorreo } from './mailer.ts';
import { diaLocal, horaLocal, mesLocal, semanaLocal } from './time.ts';
import { LIMITES_POR_DEFECTO } from './db.ts';
import { entero, obj } from './validators.ts';

export function listarAliados(ctx: Ctx, estado?: string | null) {
  const rows = estado
    ? all(ctx, `SELECT a.*, u.correo FROM aliados a JOIN usuarios u ON u.id = a.usuario_id WHERE a.estado = ? ORDER BY a.nombre`, estado)
    : all(ctx, `SELECT a.*, u.correo FROM aliados a JOIN usuarios u ON u.id = a.usuario_id ORDER BY a.estado, a.nombre`);
  return rows.map((a) => ({ id: a.id, nombre: a.nombre, ubicacion: a.ubicacion_campus, horario: a.horario_atencion, estado: a.estado, correo: a.correo }));
}

export function decidirAliado(ctx: Ctx, aliadoId: string, decision: 'aprobado' | 'rechazado') {
  const a = get(ctx, 'SELECT a.*, u.correo FROM aliados a JOIN usuarios u ON u.id = a.usuario_id WHERE a.id = ?', aliadoId);
  if (!a) throw new HttpError(404, 'aliado_no_encontrado', 'No encontramos esa cafetería.');
  run(ctx, 'UPDATE aliados SET estado = ? WHERE id = ?', decision, aliadoId);
  enviarCorreo(ctx, a.correo, decision === 'aprobado' ? 'Tu cafetería fue aprobada' : 'Sobre tu solicitud en Plato Solidario',
    decision === 'aprobado' ? `¡Buenas noticias! ${a.nombre} ya fue aprobada y puede publicar cupos y validar entregas. Gracias por sumarte a Plato Solidario.` : `Gracias por tu interés en Plato Solidario. Por ahora no pudimos aprobar a ${a.nombre}. Si tienes dudas, comunícate con Bienestar Universitario.`);
  return { id: aliadoId, estado: decision };
}

export const verLimites = (ctx: Ctx) => limites(ctx);

export function guardarLimites(ctx: Ctx, body: unknown) {
  const o = obj(body);
  for (const clave of Object.keys(o)) {
    if (!(clave in LIMITES_POR_DEFECTO)) throw new HttpError(400, 'datos_invalidos', `Límite desconocido: ${clave}.`);
    const min = clave === 'max_reservas_activas' || clave === 'umbral_no_recogidas' ? 1 : 0;
    run(ctx, 'UPDATE configuracion SET valor = ? WHERE clave = ?', entero(o, clave, min, 50), clave);
  }
  return limites(ctx);
}

const contar = (filas: string[]): Record<string, number> => {
  const m: Record<string, number> = {};
  for (const k of filas) m[k] = (m[k] ?? 0) + 1;
  return m;
};

/** Estadísticas agregadas. Ninguna consulta toca estudiante_id. */
export function estadisticas(ctx: Ctx) {
  const ahora = ctx.now();
  const entregas = all(ctx, 'SELECT e.fecha, e.tipo, a.nombre AS aliado FROM entregas e JOIN aliados a ON a.id = e.aliado_id');
  const porDia = contar(entregas.map((e) => diaLocal(e.fecha)));
  const porSemana = contar(entregas.map((e) => semanaLocal(e.fecha)));
  const porMes = contar(entregas.map((e) => mesLocal(e.fecha)));
  const hoy = diaLocal(ahora);

  const donados = get(ctx, `SELECT COALESCE(SUM(cantidad), 0) AS n FROM donaciones WHERE estado = 'confirmada'`)!.n as number;
  const usadosDonacion = get(ctx, `SELECT COUNT(*) AS n FROM entregas e JOIN cupos c ON c.id = e.cupo_id WHERE c.origen = 'donacion'`)!.n as number;
  const vencidos = get(ctx, `SELECT COUNT(*) AS n FROM reservas WHERE estado = 'vencida'`)!.n as number;
  const demanda = contar(all(ctx, 'SELECT creada_en FROM reservas').map((r) => String(horaLocal(r.creada_en))));
  const activas = contar(entregas.map((e) => e.aliado));

  return {
    generadoEn: ahora.toISOString(),
    datosDemo: get(ctx, `SELECT valor FROM meta WHERE clave = 'datos_demo'`)?.valor === '1',
    entregadosHoy: porDia[hoy] ?? 0,
    entregadosSemana: porSemana[semanaLocal(ahora)] ?? 0,
    entregadosMes: porMes[mesLocal(ahora)] ?? 0,
    entregadosPorDia: Object.entries(porDia).sort().map(([dia, entregados]) => ({ dia, entregados })),
    cuposDonados: donados,
    cuposDonadosUsados: usadosDonacion,
    cuposVencidosSinUsar: vencidos,
    demandaPorHora: Object.entries(demanda).map(([hora, reservas]) => ({ hora: Number(hora), reservas })).sort((a, b) => a.hora - b.hora),
    cafeteriasMasActivas: Object.entries(activas).map(([cafeteria, entregados]) => ({ cafeteria, entregados })).sort((a, b) => b.entregados - a.entregados),
  };
}

const celda = (v: string | number): string => `"${String(v).replace(/"/g, '""')}"`;

export function estadisticasCsv(ctx: Ctx): string {
  const e = estadisticas(ctx);
  const filas: (string | number)[][] = [
    ['seccion', 'clave', 'valor'],
    ['resumen', 'entregados_hoy', e.entregadosHoy],
    ['resumen', 'entregados_semana', e.entregadosSemana],
    ['resumen', 'entregados_mes', e.entregadosMes],
    ['resumen', 'cupos_donados', e.cuposDonados],
    ['resumen', 'cupos_donados_usados', e.cuposDonadosUsados],
    ['resumen', 'cupos_vencidos_sin_usar', e.cuposVencidosSinUsar],
    ...e.entregadosPorDia.map((d): (string | number)[] => ['entregas_por_dia', d.dia, d.entregados]),
    ...e.demandaPorHora.map((d): (string | number)[] => ['demanda_por_hora', d.hora, d.reservas]),
    ...e.cafeteriasMasActivas.map((d): (string | number)[] => ['cafeterias', d.cafeteria, d.entregados]),
  ];
  return filas.map((f) => f.map(celda).join(',')).join('\n') + '\n';
}

/**
 * Cifras públicas para la portada. SOLO números agregados: nunca nombres, correos ni ids.
 * El mes se calcula en hora de Colombia (UTC-5).
 */
export function impacto(ctx: Ctx): { platosEntregadosMes: number; cafeteriasAliadas: number } {
  const [anio, mes] = mesLocal(ctx.now()).split('-').map(Number) as [number, number];
  const desde = new Date(Date.UTC(anio, mes - 1, 1, 5)).toISOString(); // 00:00 en Colombia
  const hasta = new Date(Date.UTC(anio, mes, 1, 5)).toISOString();
  return {
    platosEntregadosMes: get(ctx, 'SELECT COUNT(*) AS n FROM entregas WHERE fecha >= ? AND fecha < ?', desde, hasta)!.n as number,
    cafeteriasAliadas: get(ctx, `SELECT COUNT(*) AS n FROM aliados WHERE estado = 'aprobado'`)!.n as number,
  };
}
