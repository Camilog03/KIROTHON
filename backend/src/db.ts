import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Config } from './config.ts';

export type Row = Record<string, any>;

export interface Ctx {
  db: DatabaseSync;
  config: Config;
  now: () => Date;
}

export const LIMITES_POR_DEFECTO: Record<string, number> = {
  limite_diario_almuerzo: 1,
  limite_diario_desayuno: 1,
  limite_diario_refrigerio: 1,
  limite_diario_mercado: 1,
  max_reservas_activas: 1,
  umbral_no_recogidas: 3,
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  rol TEXT NOT NULL,
  nombre TEXT,
  correo TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  estado TEXT NOT NULL,                 -- pendiente_verificacion | activo
  fecha_registro TEXT NOT NULL,
  notif_cupos INTEGER NOT NULL DEFAULT 0,
  autoriza_datos_en TEXT NOT NULL,
  codigo_verif TEXT,
  codigo_verif_exp TEXT,
  intentos_verif INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS aliados (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL UNIQUE REFERENCES usuarios(id),
  nombre TEXT NOT NULL,
  ubicacion_campus TEXT NOT NULL,
  horario_atencion TEXT NOT NULL,
  estado TEXT NOT NULL                  -- pendiente | aprobado | rechazado
);
CREATE TABLE IF NOT EXISTS donaciones (
  id TEXT PRIMARY KEY,
  donante_id TEXT NOT NULL REFERENCES usuarios(id),
  aliado_id TEXT NOT NULL REFERENCES aliados(id),
  tipo TEXT NOT NULL,
  cantidad INTEGER NOT NULL,
  anonimo INTEGER NOT NULL,
  estado TEXT NOT NULL,                 -- pendiente | confirmada
  fecha TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cupos (
  id TEXT PRIMARY KEY,
  aliado_id TEXT NOT NULL REFERENCES aliados(id),
  donacion_id TEXT REFERENCES donaciones(id),
  tipo TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  cantidad_total INTEGER NOT NULL,
  cantidad_disponible INTEGER NOT NULL CHECK (cantidad_disponible >= 0),
  inicio TEXT NOT NULL,
  fin TEXT NOT NULL,
  origen TEXT NOT NULL,                 -- donacion | excedente
  fecha TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reservas (
  id TEXT PRIMARY KEY,
  cupo_id TEXT NOT NULL REFERENCES cupos(id),
  estudiante_id TEXT NOT NULL REFERENCES usuarios(id),  -- SOLO uso interno del backend
  codigo_corto TEXT NOT NULL UNIQUE,
  firma_qr TEXT NOT NULL,
  estado TEXT NOT NULL,                 -- activa | entregada | vencida | cancelada
  creada_en TEXT NOT NULL,
  expira_en TEXT NOT NULL,
  entregada_en TEXT,
  aviso_1h INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_reservas_est ON reservas(estudiante_id, estado);
-- Registro que ve el aliado: guarda solo el ID de la reserva, nunca el del estudiante.
CREATE TABLE IF NOT EXISTS entregas (
  reserva_id TEXT PRIMARY KEY,
  cupo_id TEXT NOT NULL,
  aliado_id TEXT NOT NULL,
  tipo TEXT NOT NULL,
  fecha TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS configuracion (clave TEXT PRIMARY KEY, valor INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS recordatorios (estudiante_id TEXT NOT NULL, mes TEXT NOT NULL, PRIMARY KEY (estudiante_id, mes));
CREATE TABLE IF NOT EXISTS intentos_login (correo TEXT NOT NULL, fecha TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_intentos_correo ON intentos_login(correo, fecha);
CREATE TABLE IF NOT EXISTS meta (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, para TEXT NOT NULL, asunto TEXT NOT NULL, cuerpo TEXT NOT NULL, fecha TEXT NOT NULL);
`;

export function abrirDb(ruta: string) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  const ins = db.prepare('INSERT OR IGNORE INTO configuracion (clave, valor) VALUES (?, ?)');
  for (const [k, v] of Object.entries(LIMITES_POR_DEFECTO)) ins.run(k, v);
  return db;
}

/** Ejecuta fn dentro de una transacción inmediata (bloquea escritores concurrentes). */
export function transaccion<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const get = (ctx: Ctx, sql: string, ...p: any[]): Row | undefined => ctx.db.prepare(sql).get(...p) as Row | undefined;
export const all = (ctx: Ctx, sql: string, ...p: any[]): Row[] => ctx.db.prepare(sql).all(...p) as Row[];
export const run = (ctx: Ctx, sql: string, ...p: any[]) => ctx.db.prepare(sql).run(...p);

export function limites(ctx: Ctx): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of all(ctx, 'SELECT clave, valor FROM configuracion')) out[r.clave] = r.valor;
  return out;
}
