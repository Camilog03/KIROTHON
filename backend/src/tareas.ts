import { all, get, limites, run, type Ctx } from './db.ts';
import { enviarCorreo } from './mailer.ts';
import { mesLocal } from './time.ts';

/**
 * Tareas periódicas (reemplazan al TTL de DynamoDB + EventBridge Scheduler):
 *  1. vence las reservas cuyo horario terminó y libera el cupo,
 *  2. avisa 1 hora antes del vencimiento,
 *  3. envía un recordatorio amable tras N reservas no recogidas en el mes (sin bloquear a nadie).
 */
export function procesarTareas(ctx: Ctx): { vencidas: number; avisos: number; recordatorios: number } {
  const ahora = ctx.now();
  const iso = ahora.toISOString();
  const lim = limites(ctx);

  // 1. Vencer y liberar
  const vencibles = all(ctx, `SELECT id, cupo_id, estudiante_id, expira_en FROM reservas WHERE estado = 'activa' AND expira_en <= ?`, iso);
  const afectados = new Set<string>();
  for (const r of vencibles) {
    const u = run(ctx, `UPDATE reservas SET estado = 'vencida' WHERE id = ? AND estado = 'activa'`, r.id);
    if (u.changes) {
      run(ctx, 'UPDATE cupos SET cantidad_disponible = cantidad_disponible + 1 WHERE id = ?', r.cupo_id);
      afectados.add(r.estudiante_id);
    }
  }

  // 2. Aviso de 1 hora
  const proximas = all(ctx, `SELECT r.id, u.correo, a.nombre AS aliado FROM reservas r
      JOIN usuarios u ON u.id = r.estudiante_id JOIN cupos c ON c.id = r.cupo_id JOIN aliados a ON a.id = c.aliado_id
      WHERE r.estado = 'activa' AND r.aviso_1h = 0 AND r.expira_en > ? AND r.expira_en <= ?`,
    iso, new Date(ahora.getTime() + 3600 * 1000).toISOString());
  for (const r of proximas) {
    run(ctx, 'UPDATE reservas SET aviso_1h = 1 WHERE id = ?', r.id);
    enviarCorreo(ctx, r.correo, 'Tu plato vence en 1 hora', `Tu plato en ${r.aliado} te espera: la reserva vence en menos de 1 hora. Si no puedes ir, cancélala desde la app para que otra persona pueda recibirlo.`);
  }

  // 3. Recordatorio amable
  let recordatorios = 0;
  const mes = mesLocal(ahora);
  for (const estudianteId of afectados) {
    const n = all(ctx, `SELECT expira_en FROM reservas WHERE estudiante_id = ? AND estado = 'vencida'`, estudianteId)
      .filter((r) => mesLocal(r.expira_en) === mes).length;
    if (n >= lim.umbral_no_recogidas! && !get(ctx, 'SELECT 1 FROM recordatorios WHERE estudiante_id = ? AND mes = ?', estudianteId, mes)) {
      run(ctx, 'INSERT INTO recordatorios (estudiante_id, mes) VALUES (?, ?)', estudianteId, mes);
      const u = get(ctx, 'SELECT correo FROM usuarios WHERE id = ?', estudianteId)!;
      enviarCorreo(ctx, u.correo, 'Un recordatorio amable', '¡Hola! Este mes algunos platos que reservaste se vencieron sin recogerse, y eso les pasa a muchas personas. Si un día no puedes ir, cancela la reserva desde la app y así otra persona podrá recibir ese plato. Puedes seguir reclamando con normalidad.');
      recordatorios++;
    }
  }
  return { vencidas: vencibles.length, avisos: proximas.length, recordatorios };
}
