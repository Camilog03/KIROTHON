import { aliadoAprobado } from './auth.ts';
import { avisarNuevosCupos } from './cupos.ts';
import { all, get, run, transaccion, type Ctx } from './db.ts';
import { HttpError } from './errors.ts';
import { enviarCorreo } from './mailer.ts';
import { diaLocal } from './time.ts';
import { entero, obj, platos, tipo, ventana } from './validators.ts';

export function crear(ctx: Ctx, donanteId: string, body: unknown) {
  const o = obj(body);
  const aliadoId = typeof o.aliadoId === 'string' ? o.aliadoId : '';
  const a = get(ctx, `SELECT * FROM aliados WHERE id = ? AND estado = 'aprobado'`, aliadoId);
  if (!a) throw new HttpError(404, 'aliado_no_encontrado', 'Elige una cafetería aliada de la lista.');
  const id = crypto.randomUUID();
  run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?)`,
    id, donanteId, a.id, tipo(o), entero(o, 'cantidad', 1, 200), o.anonimo === true ? 1 : 0, ctx.now().toISOString());
  return { id, estado: 'pendiente', mensaje: `¡Gracias por compartir! Registramos tu donación. Cuando ${a.nombre} confirme el pago, los platos quedarán disponibles para estudiantes de Univalle.` };
}

export function mias(ctx: Ctx, donanteId: string) {
  return all(ctx, `SELECT d.*, a.nombre AS aliado_nombre,
      (SELECT COUNT(*) FROM entregas e JOIN cupos c ON c.id = e.cupo_id WHERE c.donacion_id = d.id) AS entregados
    FROM donaciones d JOIN aliados a ON a.id = d.aliado_id WHERE d.donante_id = ? ORDER BY d.fecha DESC`, donanteId)
    .map((d) => ({ id: d.id, aliado: d.aliado_nombre, tipo: d.tipo, cantidad: d.cantidad, anonimo: !!d.anonimo, estado: d.estado, fecha: d.fecha, entregados: d.entregados }));
}

export function pendientesDelAliado(ctx: Ctx, usuarioId: string) {
  const a = aliadoAprobado(ctx, usuarioId);
  return all(ctx, `SELECT d.id, d.tipo, d.cantidad, d.anonimo, d.fecha, u.nombre AS donante_nombre
      FROM donaciones d JOIN usuarios u ON u.id = d.donante_id
      WHERE d.aliado_id = ? AND d.estado = 'pendiente' ORDER BY d.fecha`, a.id)
    // Nunca se expone el correo; el nombre solo si el donante no eligió anonimato.
    .map((d) => ({ id: d.id, tipo: d.tipo, cantidad: d.cantidad, fecha: d.fecha, donante: d.anonimo ? null : (d.donante_nombre ?? 'Donante') }));
}

export function confirmar(ctx: Ctx, usuarioId: string, donacionId: string, body: unknown) {
  const a = aliadoAprobado(ctx, usuarioId);
  const { inicio, fin } = ventana(obj(body), ctx.now());
  const cupoId = crypto.randomUUID();
  const d = transaccion(ctx.db, () => {
    const d = get(ctx, 'SELECT * FROM donaciones WHERE id = ? AND aliado_id = ?', donacionId, a.id);
    if (!d) throw new HttpError(404, 'donacion_no_encontrada', 'No encontramos esa donación.');
    const r = run(ctx, `UPDATE donaciones SET estado = 'confirmada' WHERE id = ? AND estado = 'pendiente'`, d.id);
    if (r.changes === 0) throw new HttpError(409, 'ya_confirmada', 'Esta donación ya estaba confirmada.');
    run(ctx, `INSERT INTO cupos (id, aliado_id, donacion_id, tipo, descripcion, cantidad_total, cantidad_disponible, inicio, fin, origen, fecha)
              VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, 'donacion', ?)`, cupoId, a.id, d.id, d.tipo, d.cantidad, d.cantidad, inicio, fin, diaLocal(ctx.now()));
    return d;
  });
  const donante = get(ctx, 'SELECT correo FROM usuarios WHERE id = ?', d.donante_id)!;
  enviarCorreo(ctx, donante.correo, 'Tu donación fue confirmada', `¡Gracias por compartir! ${a.nombre} confirmó tu donación: ${platos(d.cantidad, d.tipo)} ${d.cantidad === 1 ? 'ya está disponible' : 'ya están disponibles'} para estudiantes de Univalle.`);
  avisarNuevosCupos(ctx, cupoId);
  return { mensaje: 'Donación confirmada. Los platos ya están disponibles para los estudiantes.', cupoId };
}
