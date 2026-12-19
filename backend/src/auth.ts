import { all, get, run, type Ctx, type Row } from './db.ts';
import { HttpError } from './errors.ts';
import { enviarCorreo } from './mailer.ts';
import { codigoNumerico, firmarJwt, hashPassword, verificarPassword } from './security.ts';
import { DOMINIO_INSTITUCIONAL, esCorreoInstitucional, esCorreoValido, normalizarCorreo, obj, texto, textoOpcional } from './validators.ts';

const VIGENCIA_CODIGO_MS = 15 * 60 * 1000;
const VIGENCIA_TOKEN_S = 8 * 60 * 60;
const MAX_FALLOS_LOGIN = 5;
const cuerpoCodigo = (codigo: string) =>
  `¡Hola! Tu código para activar tu cuenta en Plato Solidario es ${codigo}. Vence en 15 minutos. Si no fuiste tú, puedes ignorar este mensaje.`;
const VENTANA_LOGIN_MS = 15 * 60 * 1000;

/**
 * Si el correo ya acumuló 5 fallos en 15 minutos, responde 429 SIN evaluar la contraseña.
 * Cuenta también correos que no existen, para no revelar cuáles están registrados.
 */
function revisarBloqueoLogin(ctx: Ctx, correo: string): void {
  const ahora = ctx.now().getTime();
  const desde = new Date(ahora - VENTANA_LOGIN_MS).toISOString();
  run(ctx, 'DELETE FROM intentos_login WHERE fecha <= ?', desde); // limpieza oportunista
  const fallos = all(ctx, 'SELECT fecha FROM intentos_login WHERE correo = ? AND fecha > ? ORDER BY fecha', correo, desde);
  if (fallos.length < MAX_FALLOS_LOGIN) return;
  // El bloqueo termina cuando el fallo que lo completó cumple 15 minutos.
  const libera = Date.parse(fallos[fallos.length - MAX_FALLOS_LOGIN]!.fecha) + VENTANA_LOGIN_MS;
  const minutos = Math.max(1, Math.ceil((libera - ahora) / 60_000));
  throw new HttpError(429, 'demasiados_intentos', `Hiciste varios intentos sin éxito. Por seguridad, espera ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'} e inténtalo de nuevo.`);
}

export function registrar(ctx: Ctx, body: unknown) {
  const o = obj(body);
  const correo = normalizarCorreo(texto(o, 'correo', 3, 120));
  const password = texto(o, 'password', 8, 100);
  const rol = o.rol;
  if (rol !== 'estudiante' && rol !== 'donante' && rol !== 'aliado') {
    throw new HttpError(400, 'datos_invalidos', 'Elige un rol: estudiante, donante o aliado.');
  }
  if (!esCorreoValido(correo)) throw new HttpError(400, 'correo_invalido', 'Escribe un correo válido.');
  // Equivale al Lambda de pre-registro de Cognito.
  if (rol === 'estudiante' && !esCorreoInstitucional(correo)) {
    throw new HttpError(
      400,
      'correo_no_institucional',
      `Para registrarte como estudiante necesitamos tu correo institucional (termina en ${DOMINIO_INSTITUCIONAL}). Así sabemos que eres de Univalle sin pedirte documentos.`,
    );
  }
  if (o.autorizaDatos !== true) {
    throw new HttpError(400, 'autorizacion_requerida', 'Necesitamos tu autorización para el tratamiento de datos personales (Ley 1581 de 2012) para crear tu cuenta.');
  }
  let aliado: { nombre: string; ubicacion: string; horario: string } | null = null;
  if (rol === 'aliado') {
    const a = obj(o.aliado);
    aliado = { nombre: texto(a, 'nombre', 2, 80), ubicacion: texto(a, 'ubicacion', 2, 120), horario: texto(a, 'horario', 2, 120) };
  }
  if (get(ctx, 'SELECT 1 FROM usuarios WHERE correo = ?', correo)) {
    throw new HttpError(409, 'correo_en_uso', 'Ya existe una cuenta con ese correo. Prueba iniciar sesión.');
  }

  const id = crypto.randomUUID();
  const ahora = ctx.now();
  const codigo = codigoNumerico();
  run(
    ctx,
    `INSERT INTO usuarios (id, rol, nombre, correo, pass_hash, estado, fecha_registro, autoriza_datos_en, codigo_verif, codigo_verif_exp)
     VALUES (?, ?, ?, ?, ?, 'pendiente_verificacion', ?, ?, ?, ?)`,
    id, rol, textoOpcional(o, 'nombre', 80) || null, correo, hashPassword(password), ahora.toISOString(), ahora.toISOString(), codigo,
    new Date(ahora.getTime() + VIGENCIA_CODIGO_MS).toISOString(),
  );
  if (aliado) {
    run(ctx, `INSERT INTO aliados (id, usuario_id, nombre, ubicacion_campus, horario_atencion, estado) VALUES (?, ?, ?, ?, ?, 'pendiente')`,
      crypto.randomUUID(), id, aliado.nombre, aliado.ubicacion, aliado.horario);
  }
  enviarCorreo(ctx, correo, 'Tu código de verificación – Plato Solidario', cuerpoCodigo(codigo));
  return {
    mensaje: 'Te enviamos un código a tu correo. Escríbelo para activar tu cuenta.',
    ...(ctx.config.devMode ? { codigoDev: codigo } : {}),
  };
}

export function verificar(ctx: Ctx, body: unknown) {
  const o = obj(body);
  const correo = normalizarCorreo(texto(o, 'correo', 3, 120));
  const codigo = texto(o, 'codigo', 4, 10);
  const u = get(ctx, 'SELECT * FROM usuarios WHERE correo = ?', correo);
  const falla = new HttpError(400, 'codigo_invalido', 'El código no es correcto o ya venció. Revisa tu correo e inténtalo de nuevo.');
  if (!u) throw falla;
  if (u.estado === 'activo') return { mensaje: 'Tu cuenta ya estaba activa.' };
  if (u.intentos_verif >= 5) throw new HttpError(429, 'demasiados_intentos', 'Hiciste varios intentos con códigos que no coinciden. Por seguridad, pide un código nuevo para continuar.');
  if (u.codigo_verif !== codigo || !u.codigo_verif_exp || u.codigo_verif_exp <= ctx.now().toISOString()) {
    run(ctx, 'UPDATE usuarios SET intentos_verif = intentos_verif + 1 WHERE id = ?', u.id);
    throw falla;
  }
  run(ctx, `UPDATE usuarios SET estado = 'activo', codigo_verif = NULL, codigo_verif_exp = NULL WHERE id = ?`, u.id);
  return { mensaje: '¡Listo! Tu cuenta quedó activa.' };
}

export function reenviarCodigo(ctx: Ctx, body: unknown) {
  const correo = normalizarCorreo(texto(obj(body), 'correo', 3, 120));
  const u = get(ctx, `SELECT * FROM usuarios WHERE correo = ? AND estado = 'pendiente_verificacion'`, correo);
  let codigoDev: string | undefined;
  if (u) {
    const codigo = codigoNumerico();
    run(ctx, 'UPDATE usuarios SET codigo_verif = ?, codigo_verif_exp = ?, intentos_verif = 0 WHERE id = ?',
      codigo, new Date(ctx.now().getTime() + VIGENCIA_CODIGO_MS).toISOString(), u.id);
    enviarCorreo(ctx, correo, 'Tu código de verificación – Plato Solidario', cuerpoCodigo(codigo));
    codigoDev = codigo;
  }
  // Misma respuesta exista o no la cuenta.
  return { mensaje: 'Si el correo está pendiente de verificar, te enviamos un código nuevo.', ...(ctx.config.devMode && codigoDev ? { codigoDev } : {}) };
}

export function login(ctx: Ctx, body: unknown) {
  const o = obj(body);
  const correo = normalizarCorreo(texto(o, 'correo', 3, 120));
  const password = texto(o, 'password', 1, 100);
  revisarBloqueoLogin(ctx, correo);
  const u = get(ctx, 'SELECT * FROM usuarios WHERE correo = ?', correo);
  if (!u || !verificarPassword(password, u.pass_hash)) {
    run(ctx, 'INSERT INTO intentos_login (correo, fecha) VALUES (?, ?)', correo, ctx.now().toISOString());
    throw new HttpError(401, 'credenciales_invalidas', 'Correo o contraseña incorrectos.');
  }
  run(ctx, 'DELETE FROM intentos_login WHERE correo = ?', correo); // acceso exitoso: se reinicia el conteo
  if (u.estado !== 'activo') {
    throw new HttpError(403, 'cuenta_sin_verificar', 'Primero activa tu cuenta con el código que te enviamos al correo.');
  }
  const exp = Math.floor(ctx.now().getTime() / 1000) + VIGENCIA_TOKEN_S;
  return { token: firmarJwt({ sub: u.id, rol: u.rol, exp }, ctx.config.jwtSecret), usuario: perfil(ctx, u) };
}

export interface Usuario extends Row {
  id: string;
  rol: string;
}

export function perfil(ctx: Ctx, u: Row) {
  const base = { id: u.id, rol: u.rol, nombre: u.nombre, correo: u.correo, notifCupos: !!u.notif_cupos };
  if (u.rol !== 'aliado') return base;
  const a = get(ctx, 'SELECT * FROM aliados WHERE usuario_id = ?', u.id);
  return { ...base, aliado: a ? { id: a.id, nombre: a.nombre, ubicacion: a.ubicacion_campus, horario: a.horario_atencion, estado: a.estado } : null };
}

export function aliadoDe(ctx: Ctx, usuarioId: string): Row {
  const a = get(ctx, 'SELECT * FROM aliados WHERE usuario_id = ?', usuarioId);
  if (!a) throw new HttpError(404, 'aliado_no_encontrado', 'No encontramos tu cafetería.');
  return a;
}

export function aliadoAprobado(ctx: Ctx, usuarioId: string): Row {
  const a = aliadoDe(ctx, usuarioId);
  if (a.estado !== 'aprobado') {
    throw new HttpError(403, 'aliado_no_aprobado', a.estado === 'pendiente'
      ? 'Tu cafetería está pendiente de aprobación por Bienestar Universitario.'
      : 'Tu cafetería no fue aprobada. Comunícate con Bienestar Universitario.');
  }
  return a;
}

export function configurarNotificaciones(ctx: Ctx, usuarioId: string, body: unknown) {
  const v = obj(body).cupos;
  if (typeof v !== 'boolean') throw new HttpError(400, 'datos_invalidos', 'Indica si quieres recibir avisos.');
  run(ctx, 'UPDATE usuarios SET notif_cupos = ? WHERE id = ?', v ? 1 : 0, usuarioId);
  return { notifCupos: v };
}

export const listarAliadosAprobados = (ctx: Ctx) =>
  all(ctx, `SELECT id, nombre, ubicacion_campus AS ubicacion, horario_atencion AS horario FROM aliados WHERE estado = 'aprobado' ORDER BY nombre`);
