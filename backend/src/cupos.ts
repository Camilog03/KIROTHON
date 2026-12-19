import { aliadoAprobado } from './auth.ts';
import { all, get, run, type Ctx } from './db.ts';
import { HttpError } from './errors.ts';
import { enviarCorreo } from './mailer.ts';
import { diaLocal } from './time.ts';
import { entero, obj, platos, textoOpcional, tipo, ventana } from './validators.ts';

const mapCupo = (r: any) => ({
  id: r.id, tipo: r.tipo, descripcion: r.descripcion, origen: r.origen,
  cantidadTotal: r.cantidad_total, cantidadDisponible: r.cantidad_disponible,
  inicio: r.inicio, fin: r.fin,
  aliado: { id: r.aliado_id, nombre: r.aliado_nombre, ubicacion: r.ubicacion_campus },
});

const SELECT_CUPO = `SELECT c.*, a.nombre AS aliado_nombre, a.ubicacion_campus FROM cupos c JOIN aliados a ON a.id = c.aliado_id`;

/** Platos que un estudiante puede reclamar ahora. */
export function listarDisponibles(ctx: Ctx, filtros: { tipo?: string | null; aliadoId?: string | null }) {
  const cond = [`a.estado = 'aprobado'`, 'c.cantidad_disponible > 0', 'c.fin > ?'];
  const params: any[] = [ctx.now().toISOString()];
  if (filtros.tipo) { cond.push('c.tipo = ?'); params.push(filtros.tipo); }
  if (filtros.aliadoId) { cond.push('c.aliado_id = ?'); params.push(filtros.aliadoId); }
  return all(ctx, `${SELECT_CUPO} WHERE ${cond.join(' AND ')} ORDER BY c.inicio, a.nombre`, ...params).map(mapCupo);
}

/** Avisa por correo a los estudiantes que activaron notificaciones. */
export function avisarNuevosCupos(ctx: Ctx, cupoId: string): void {
  const c = get(ctx, `${SELECT_CUPO} WHERE c.id = ?`, cupoId);
  if (!c) return;
  for (const u of all(ctx, `SELECT correo FROM usuarios WHERE rol = 'estudiante' AND estado = 'activo' AND notif_cupos = 1`)) {
    enviarCorreo(ctx, u.correo, 'Hay platos disponibles hoy', `Hay ${platos(c.cantidad_disponible, c.tipo)} disponibles en ${c.aliado_nombre} (${c.ubicacion_campus}). Entra a Plato Solidario y reclama el tuyo cuando quieras.`);
  }
}

export function publicar(ctx: Ctx, usuarioId: string, body: unknown) {
  const a = aliadoAprobado(ctx, usuarioId);
  const o = obj(body);
  const origen = o.origen === 'donacion' ? 'donacion' : 'excedente';
  const { inicio, fin } = ventana(o, ctx.now());
  const cantidad = entero(o, 'cantidad', 1, 500);
  const id = crypto.randomUUID();
  run(ctx, `INSERT INTO cupos (id, aliado_id, tipo, descripcion, cantidad_total, cantidad_disponible, inicio, fin, origen, fecha)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, a.id, tipo(o), textoOpcional(o, 'descripcion', 200), cantidad, cantidad, inicio, fin, origen, diaLocal(ctx.now()));
  avisarNuevosCupos(ctx, id);
  return mapCupo(get(ctx, `${SELECT_CUPO} WHERE c.id = ?`, id));
}

export function misCupos(ctx: Ctx, usuarioId: string) {
  const a = aliadoAprobado(ctx, usuarioId);
  const desde = new Date(ctx.now().getTime() - 24 * 3600 * 1000).toISOString();
  return all(ctx, `${SELECT_CUPO} WHERE c.aliado_id = ? AND c.fin > ? ORDER BY c.inicio DESC`, a.id, desde).map(mapCupo);
}

/** Reabre con un nuevo horario los cupos de donación que no se usaron. */
export function reabrir(ctx: Ctx, usuarioId: string, cupoId: string, body: unknown) {
  const a = aliadoAprobado(ctx, usuarioId);
  const c = get(ctx, 'SELECT * FROM cupos WHERE id = ? AND aliado_id = ?', cupoId, a.id);
  if (!c) throw new HttpError(404, 'cupo_no_encontrado', 'No encontramos ese cupo.');
  if (c.origen !== 'donacion') throw new HttpError(400, 'no_reabrible', 'Solo se reabren cupos de donación. Los excedentes se publican de nuevo cada día.');
  if (c.cantidad_disponible < 1) throw new HttpError(409, 'sin_cupos', 'Este cupo no tiene platos pendientes.');
  const { inicio, fin } = ventana(obj(body), ctx.now());
  run(ctx, 'UPDATE cupos SET inicio = ?, fin = ? WHERE id = ?', inicio, fin, c.id);
  avisarNuevosCupos(ctx, c.id);
  return mapCupo(get(ctx, `${SELECT_CUPO} WHERE c.id = ?`, c.id));
}
