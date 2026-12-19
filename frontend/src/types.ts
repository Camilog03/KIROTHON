export type Rol = 'estudiante' | 'donante' | 'aliado' | 'admin';
export type Tipo = 'almuerzo' | 'desayuno' | 'refrigerio' | 'mercado';
export const TIPOS: Tipo[] = ['almuerzo', 'desayuno', 'refrigerio', 'mercado'];

export interface Usuario {
  id: string;
  rol: Rol;
  nombre: string | null;
  correo: string;
  notifCupos: boolean;
  aliado?: { id: string; nombre: string; ubicacion: string; horario: string; estado: 'pendiente' | 'aprobado' | 'rechazado' } | null;
}

export interface Cupo {
  id: string;
  tipo: Tipo;
  descripcion: string;
  origen: 'donacion' | 'excedente';
  cantidadTotal: number;
  cantidadDisponible: number;
  inicio: string;
  fin: string;
  aliado: { id: string; nombre: string; ubicacion: string };
}

export interface Reserva {
  id: string;
  estado: string;
  codigoCorto: string;
  qr: string;
  expiraEn: string;
  plato: { tipo: Tipo; descripcion: string; aliado: string; ubicacion: string; inicio: string; fin: string };
}

export interface AliadoPublico { id: string; nombre: string; ubicacion: string; horario: string }
export interface Donacion { id: string; aliado: string; tipo: Tipo; cantidad: number; anonimo: boolean; estado: 'pendiente' | 'confirmada'; fecha: string; entregados: number }
