import { HttpError } from './errors.ts';

export const DOMINIO_INSTITUCIONAL = '@correounivalle.edu.co';
export const TIPOS = ['almuerzo', 'desayuno', 'refrigerio', 'mercado'] as const;
export type Tipo = (typeof TIPOS)[number];
export const ROLES = ['estudiante', 'donante', 'aliado', 'admin'] as const;
export type Rol = (typeof ROLES)[number];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizarCorreo = (c: string): string => c.trim().toLowerCase();
export const esCorreoValido = (c: string): boolean => EMAIL.test(c);

export function esCorreoInstitucional(correo: string): boolean {
  const c = normalizarCorreo(correo);
  return esCorreoValido(c) && c.endsWith(DOMINIO_INSTITUCIONAL) && c.length > DOMINIO_INSTITUCIONAL.length;
}

/** Cantidad con su plural: "5 almuerzos", "1 desayuno". Se usa en los correos. */
export const platos = (n: number, tipo: string): string => `${n} ${tipo}${n === 1 ? '' : 's'}`;

/** Nombre del campo como lo diría una persona, para no mostrar identificadores técnicos en los mensajes. */
const ETIQUETAS: Record<string, string> = {
  password: 'contraseña', correo: 'correo', codigo: 'código', nombre: 'nombre', ubicacion: 'ubicación', horario: 'horario',
  descripcion: 'descripción', cantidad: 'cantidad', inicio: 'hora de inicio', fin: 'hora de fin', tipo: 'tipo de comida',
};
const etiqueta = (campo: string): string => ETIQUETAS[campo] ?? campo;

type Obj = Record<string, unknown>;

export function obj(v: unknown): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    throw new HttpError(400, 'datos_invalidos', 'Los datos enviados no son válidos.');
  }
  return v as Obj;
}

export function texto(o: Obj, campo: string, min = 1, max = 200): string {
  const v = o[campo];
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max) {
    throw new HttpError(400, 'datos_invalidos', `Revisa el campo "${etiqueta(campo)}".`);
  }
  return v.trim();
}

export function textoOpcional(o: Obj, campo: string, max = 200): string {
  const v = o[campo];
  if (v === undefined || v === null || v === '') return '';
  return texto(o, campo, 0, max);
}

export function entero(o: Obj, campo: string, min: number, max: number): number {
  const v = o[campo];
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new HttpError(400, 'datos_invalidos', `El campo "${etiqueta(campo)}" debe ser un número entero entre ${min} y ${max}.`);
  }
  return v;
}

export function tipo(o: Obj, campo = 'tipo'): Tipo {
  const v = o[campo];
  if (typeof v !== 'string' || !(TIPOS as readonly string[]).includes(v)) {
    throw new HttpError(400, 'datos_invalidos', `Tipo de comida no válido. Opciones: ${TIPOS.join(', ')}.`);
  }
  return v as Tipo;
}

export function fechaIso(o: Obj, campo: string): string {
  const v = o[campo];
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  if (Number.isNaN(t)) throw new HttpError(400, 'datos_invalidos', `La ${etiqueta(campo)} no es válida. Revísala e inténtalo de nuevo.`);
  return new Date(t).toISOString();
}

export function ventana(o: Obj, ahora: Date): { inicio: string; fin: string } {
  const inicio = fechaIso(o, 'inicio');
  const fin = fechaIso(o, 'fin');
  if (fin <= inicio) throw new HttpError(400, 'horario_invalido', 'La hora de fin debe ser después de la hora de inicio.');
  if (fin <= ahora.toISOString()) throw new HttpError(400, 'horario_invalido', 'El horario de recogida ya pasó.');
  return { inicio, fin };
}
