// Colombia (America/Bogota) es UTC-5 todo el año, sin horario de verano.
const OFFSET_MS = -5 * 60 * 60 * 1000;

const local = (iso: string | Date): Date => new Date(new Date(iso).getTime() + OFFSET_MS);

/** "YYYY-MM-DD" en hora de Colombia. */
export const diaLocal = (iso: string | Date): string => local(iso).toISOString().slice(0, 10);
/** "YYYY-MM" en hora de Colombia. */
export const mesLocal = (iso: string | Date): string => local(iso).toISOString().slice(0, 7);
/** Hora del día (0-23) en Colombia. */
export const horaLocal = (iso: string | Date): number => local(iso).getUTCHours();
/** Lunes de la semana (YYYY-MM-DD) en hora de Colombia. */
export function semanaLocal(iso: string | Date): string {
  const d = local(iso);
  const dia = (d.getUTCDay() + 6) % 7; // lunes = 0
  d.setUTCDate(d.getUTCDate() - dia);
  return d.toISOString().slice(0, 10);
}
