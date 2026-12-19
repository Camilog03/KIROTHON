import { all, get, limites, run, transaccion, type Ctx, type Row } from './db.ts';
import { HttpError } from './errors.ts';
import { enviarCorreo } from './mailer.ts';
import { armarQr, codigoCorto, firmaQr, firmasIguales, leerQr } from './security.ts';
import { diaLocal } from './time.ts';

const vista = (r: Row) => ({
  id: r.id,
  estado: r.estado,
  codigoCorto: r.codigo_corto,
  qr: armarQr(r.id, r.firma_qr),
  expiraEn: r.expira_en,
  plato: { tipo: r.tipo, descripcion: r.descripcion, aliado: r.aliado_nombre, ubicacion: r.ubicacion_campus, inicio: r.inicio, fin: r.fin },
});

const SELECT = `SELECT r.*, c.tipo, c.descripcion, c.inicio, c.fin, a.nombre AS aliado_nombre, a.ubicacion_campus
  FROM reservas r JOIN cupos c ON c.id = r.cupo_id JOIN aliados a ON a.id = c.aliado_id`;

/**
 * Reclama un plato. La resta de cupos es una escritura condicional
 * (UPDATE ... WHERE cantidad_disponible > 0) dentro de una transacción inmediata,
 * igual que el ConditionExpression de DynamoDB: nunca se reserva dos veces el mismo cupo.
 */
export function reclamar(ctx: Ctx, estudianteId: string, cupoId: string) {
  const ahora = ctx.now();
  const id = crypto.randomUUID();
  transaccion(ctx.db, () => {
    const cupo = get(ctx, `SELECT c.*, a.estado AS aliado_estado FROM cupos c JOIN aliados a ON a.id = c.aliado_id WHERE c.id = ?`, cupoId);
    if (!cupo || cupo.aliado_estado !== 'aprobado') throw new HttpError(404, 'cupo_no_encontrado', 'No encontramos ese plato.');
    if (cupo.fin <= ahora.toISOString()) throw new HttpError(410, 'cupo_vencido', 'El horario de recogida de este plato ya terminó.');

    const lim = limites(ctx);
    const activas = get(ctx, `SELECT COUNT(*) AS n FROM reservas WHERE estudiante_id = ? AND estado = 'activa'`, estudianteId)!.n;
    if (activas >= lim.max_reservas_activas!) {
      throw new HttpError(409, 'reserva_activa', 'Ya tienes un plato reservado. Recógelo o cancélalo para reclamar otro.');
    }
    const hoy = diaLocal(ahora);
    const delDia = all(ctx, `SELECT r.creada_en FROM reservas r JOIN cupos c ON c.id = r.cupo_id
        WHERE r.estudiante_id = ? AND c.tipo = ? AND r.estado IN ('activa', 'entregada')`, estudianteId, cupo.tipo)
      .filter((r) => diaLocal(r.creada_en) === hoy).length;
    if (delDia >= (lim[`limite_diario_${cupo.tipo}`] ?? 1)) {
      throw new HttpError(409, 'limite_diario', `Hoy ya usaste tu ${cupo.tipo}. Mañana puedes reclamar otro, así la ayuda alcanza para más estudiantes.`);
    }

    const r = run(ctx, 'UPDATE cupos SET cantidad_disponible = cantidad_disponible - 1 WHERE id = ? AND cantidad_disponible > 0', cupoId);
    if (r.changes === 0) throw new HttpError(409, 'sin_cupos', 'Ese plato se acabó justo ahora. Mira si hay otros disponibles.');

    const firma = firmaQr(ctx.config.qrSecret, id, cupoId, cupo.fin);
    for (let intento = 0; ; intento++) {
      try {
        run(ctx, `INSERT INTO reservas (id, cupo_id, estudiante_id, codigo_corto, firma_qr, estado, creada_en, expira_en)
                  VALUES (?, ?, ?, ?, ?, 'activa', ?, ?)`, id, cupoId, estudianteId, codigoCorto(), firma, ahora.toISOString(), cupo.fin);
        break;
      } catch (e) {
        if (intento >= 5 || !String((e as Error).message).includes('UNIQUE')) throw e;
      }
    }
  });
  return vista(get(ctx, `${SELECT} WHERE r.id = ?`, id)!);
}

export function miReserva(ctx: Ctx, estudianteId: string) {
  const activa = get(ctx, `${SELECT} WHERE r.estudiante_id = ? AND r.estado = 'activa' ORDER BY r.creada_en DESC`, estudianteId);
  return { reserva: activa ? vista(activa) : null };
}

export function cancelar(ctx: Ctx, estudianteId: string, reservaId: string) {
  transaccion(ctx.db, () => {
    const r = get(ctx, 'SELECT * FROM reservas WHERE id = ? AND estudiante_id = ?', reservaId, estudianteId);
    if (!r) throw new HttpError(404, 'reserva_no_encontrada', 'No encontramos esa reserva.');
    if (r.estado !== 'activa') throw new HttpError(409, 'reserva_no_activa', 'Esta reserva ya no está activa.');
    run(ctx, `UPDATE reservas SET estado = 'cancelada' WHERE id = ?`, r.id);
    run(ctx, 'UPDATE cupos SET cantidad_disponible = cantidad_disponible + 1 WHERE id = ?', r.cupo_id);
  });
  return { mensaje: 'Cancelaste tu reserva. Gracias por avisar, el plato queda libre para otra persona.' };
}

export type Motivo = 'valido' | 'vencido' | 'usado' | 'no_existe' | 'cancelado' | 'otra_cafeteria';

const ETIQUETA: Record<string, string> = { almuerzo: 'almuerzo', desayuno: 'desayuno', refrigerio: 'refrigerio', mercado: 'mercado' };

/** Valida un QR o código corto en la cafetería. Nunca devuelve datos del estudiante. */
export function validar(ctx: Ctx, aliadoId: string, entrada: unknown) {
  const texto = typeof entrada === 'string' ? entrada.trim() : '';
  const fallo = (motivo: Motivo, mensaje: string) => ({ valido: false, motivo, mensaje });

  let reserva: Row | undefined;
  const qr = leerQr(texto);
  if (qr) {
    reserva = get(ctx, 'SELECT * FROM reservas WHERE id = ?', qr.reservaId);
    if (reserva && !firmasIguales(qr.firma, firmaQr(ctx.config.qrSecret, reserva.id, reserva.cupo_id, reserva.expira_en))) reserva = undefined;
  } else if (/^[A-Za-z0-9]{6}$/.test(texto)) {
    reserva = get(ctx, 'SELECT * FROM reservas WHERE codigo_corto = ?', texto.toUpperCase());
  }
  if (!reserva) return fallo('no_existe', '❌ Código no válido: no existe o no es legible.');

  const cupo = get(ctx, 'SELECT * FROM cupos WHERE id = ?', reserva.cupo_id)!;
  if (cupo.aliado_id !== aliadoId) return fallo('otra_cafeteria', '❌ Este código es de otra cafetería.');
  if (reserva.estado === 'entregada') return fallo('usado', '❌ Este código ya fue usado.');
  if (reserva.estado === 'cancelada') return fallo('cancelado', '❌ La reserva fue cancelada.');
  if (reserva.estado === 'vencida' || reserva.expira_en <= ctx.now().toISOString()) return fallo('vencido', '❌ Este código está vencido.');

  const ahora = ctx.now().toISOString();
  const entregado = transaccion(ctx.db, () => {
    const r = run(ctx, `UPDATE reservas SET estado = 'entregada', entregada_en = ? WHERE id = ? AND estado = 'activa' AND expira_en > ?`, ahora, reserva!.id, ahora);
    if (r.changes === 0) return false;
    run(ctx, 'INSERT INTO entregas (reserva_id, cupo_id, aliado_id, tipo, fecha) VALUES (?, ?, ?, ?, ?)', reserva!.id, cupo.id, aliadoId, cupo.tipo, ahora);
    return true;
  });
  if (!entregado) return fallo('usado', '❌ Este código ya fue usado.');

  if (cupo.donacion_id) avisarEntrega(ctx, cupo.donacion_id);
  return { valido: true, motivo: 'valido' as Motivo, mensaje: `✅ Válido: 1 ${ETIQUETA[cupo.tipo] ?? cupo.tipo}` };
}

/** Correo agregado al donante: solo cantidades, nunca quién recibió. */
function avisarEntrega(ctx: Ctx, donacionId: string): void {
  const d = get(ctx, `SELECT d.cantidad, u.correo FROM donaciones d JOIN usuarios u ON u.id = d.donante_id WHERE d.id = ?`, donacionId);
  if (!d) return;
  const n = get(ctx, `SELECT COUNT(*) AS n FROM entregas e JOIN cupos c ON c.id = e.cupo_id WHERE c.donacion_id = ?`, donacionId)!.n;
  enviarCorreo(ctx, d.correo, 'Tu donación está llegando', `Tu donación ya llegó a ${n} de ${d.cantidad} ${d.cantidad === 1 ? 'estudiante' : 'estudiantes'}. ¡Gracias por compartir!`);
}
