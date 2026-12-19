const CLAVE = 'plato_token';

export const guardarToken = (t: string | null) => (t ? localStorage.setItem(CLAVE, t) : localStorage.removeItem(CLAVE));
export const leerToken = () => localStorage.getItem(CLAVE);

export class ApiError extends Error {
  status: number;
  codigo: string;
  constructor(status: number, codigo: string, mensaje: string) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
  }
}

export async function api<T = any>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const token = leerToken();
  let res: Response;
  try {
    res = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: { ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ApiError(0, 'sin_conexion', 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.');
  }
  if (res.status === 401 && token && !ruta.startsWith('/auth/')) {
    guardarToken(null);
    window.dispatchEvent(new Event('sesion-vencida'));
  }
  if (!res.ok) {
    const e = await res.json().catch(() => null);
    throw new ApiError(res.status, e?.error?.codigo ?? 'error', e?.error?.mensaje ?? 'Algo salió mal. Inténtalo de nuevo.');
  }
  return (res.headers.get('content-type') ?? '').includes('json') ? res.json() : (res.text() as unknown as T);
}

export async function descargarCsv(ruta: string, nombre: string) {
  const token = leerToken();
  const res = await fetch(`/api${ruta}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError(res.status, 'error', 'No pudimos descargar el archivo.');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

const TZ = 'America/Bogota';
export const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
export const rango = (a: string, b: string) => `${hora(a)} a ${hora(b)}`;
export const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: TZ });

/** Convierte "HH:MM" de hoy (hora de Colombia) a ISO. */
export function horaDeHoyAIso(hhmm: string): string {
  const dia = new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);
  return new Date(`${dia}T${hhmm}:00-05:00`).toISOString();
}
