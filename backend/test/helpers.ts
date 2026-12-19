import { cargarConfig } from '../src/config.ts';
import { abrirDb, run, type Ctx } from '../src/db.ts';
import { hashPassword } from '../src/security.ts';

export interface Reloj { t: number; ctx: Ctx }

export function nuevoCtx(inicio = '2025-03-10T15:00:00.000Z'): Ctx & { avanzar: (min: number) => void } {
  const config = { ...cargarConfig({}), logCorreos: false };
  const reloj = { t: Date.parse(inicio) };
  const ctx = { db: abrirDb(':memory:'), config, now: () => new Date(reloj.t) } as Ctx & { avanzar: (min: number) => void };
  ctx.avanzar = (min) => { reloj.t += min * 60_000; };
  return ctx;
}

export function crearUsuario(ctx: Ctx, rol: string, correo: string): string {
  const id = crypto.randomUUID();
  const iso = ctx.now().toISOString();
  run(ctx, `INSERT INTO usuarios (id, rol, nombre, correo, pass_hash, estado, fecha_registro, autoriza_datos_en) VALUES (?, ?, ?, ?, ?, 'activo', ?, ?)`,
    id, rol, correo.split('@')[0], correo, hashPassword('Password123'), iso, iso);
  return id;
}

export function crearAliado(ctx: Ctx, nombre: string, estado = 'aprobado') {
  const usuarioId = crearUsuario(ctx, 'aliado', `${nombre.replace(/\s/g, '').toLowerCase()}@ejemplo.com`);
  const id = crypto.randomUUID();
  run(ctx, `INSERT INTO aliados (id, usuario_id, nombre, ubicacion_campus, horario_atencion, estado) VALUES (?, ?, ?, 'Campus', '7-5', ?)`, id, usuarioId, nombre, estado);
  return { id, usuarioId };
}

export function crearCupo(ctx: Ctx, aliadoId: string, opts: { tipo?: string; cantidad?: number; finMin?: number; origen?: string; donacionId?: string } = {}): string {
  const id = crypto.randomUUID();
  const n = opts.cantidad ?? 5;
  const ahora = ctx.now().getTime();
  run(ctx, `INSERT INTO cupos (id, aliado_id, donacion_id, tipo, descripcion, cantidad_total, cantidad_disponible, inicio, fin, origen, fecha)
            VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, '2025-03-10')`,
    id, aliadoId, opts.donacionId ?? null, opts.tipo ?? 'almuerzo', n, n, new Date(ahora).toISOString(),
    new Date(ahora + (opts.finMin ?? 180) * 60_000).toISOString(), opts.origen ?? 'excedente');
  return id;
}
