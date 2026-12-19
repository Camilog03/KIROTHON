import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

export function Boton({ variante = 'primario', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'peligro' }) {
  const estilos = {
    primario: 'bg-univalle-600 text-white hover:bg-univalle-700',
    secundario: 'bg-white text-stone-800 border border-stone-500 hover:bg-stone-100',
    peligro: 'bg-white text-red-800 border border-red-800 hover:bg-red-50',
  }[variante];
  return <button {...p} className={`min-h-12 rounded-xl px-5 py-2 font-semibold disabled:opacity-50 ${estilos} ${className}`} />;
}

export function Campo({ etiqueta, ayuda, className = '', ...p }: React.InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string }) {
  const idAyuda = useId();
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-800">{etiqueta}</span>
      <input {...p} aria-describedby={ayuda ? idAyuda : p['aria-describedby']} className={`min-h-12 w-full rounded-xl border border-stone-500 bg-white px-3 py-2 ${className}`} />
      {ayuda && <span id={idAyuda} className="mt-1 block text-sm text-stone-700">{ayuda}</span>}
    </label>
  );
}

export function Seleccion({ etiqueta, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { etiqueta: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-800">{etiqueta}</span>
      <select {...p} className="min-h-12 w-full rounded-xl border border-stone-500 bg-white px-3 py-2">{children}</select>
    </label>
  );
}

export function Alerta({ tipo = 'error', children }: { tipo?: 'error' | 'ok' | 'info'; children: ReactNode }) {
  // Error: fondo rosado + borde izquierdo + ícono, para no confundirlo con el rojo de marca.
  const c = {
    error: 'border-alerta-borde bg-alerta-fondo text-stone-900',
    ok: 'border-green-700 bg-green-50 text-green-900',
    info: 'border-sky-700 bg-sky-50 text-sky-900',
  }[tipo];
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded-xl border-l-4 p-3 text-sm ${c}`}>
      {tipo === 'error' && <span aria-hidden="true">⚠️</span>}
      <div>{children}</div>
    </div>
  );
}

export const Tarjeta = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-stone-300 bg-white p-4 shadow-sm ${className}`}>{children}</section>
);

/** Estado vacío cálido: un mensaje amable y, si aplica, una acción clara. */
export const Vacio = ({ icono = '🌱', titulo, children }: { icono?: string; titulo: string; children?: ReactNode }) => (
  <Tarjeta className="text-center">
    <p className="text-3xl" aria-hidden="true">{icono}</p>
    <p className="mt-1 text-lg font-semibold">{titulo}</p>
    {children && <div className="mt-2 text-stone-700">{children}</div>}
  </Tarjeta>
);

export const Cargando = () => <p role="status" className="py-8 text-center text-stone-700">Cargando…</p>;

export const Titulo = ({ children }: { children: ReactNode }) => <h1 className="mb-4 text-2xl font-bold text-univalle-800">{children}</h1>;

/** Carga datos al montar y permite recargar. */
export function useCarga<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const recargar = () => {
    setCargando(true);
    fn().then((d) => { setDatos(d); setError(''); }).catch((e) => setError(e.message)).finally(() => setCargando(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(recargar, deps);
  return { datos, error, cargando, recargar };
}

export const NOMBRE_TIPO: Record<string, string> = { almuerzo: 'Almuerzo', desayuno: 'Desayuno', refrigerio: 'Refrigerio', mercado: 'Mercado' };

/** Emoji decorativo: los lectores de pantalla lo ignoran. */
export const Icono = ({ c }: { c: string }) => <span aria-hidden="true">{c}</span>;

/** Enlace que está solo en su línea: objetivo táctil de 48 px. */
export const CLASE_ENLACE = 'inline-flex min-h-12 items-center px-1 font-semibold text-univalle-700 underline';

/** Navegación entre secciones de un panel (botones con aria-current, sin roles de pestaña a medias). */
export function Secciones<T extends string>({ valor, onCambiar, opciones }: { valor: T; onCambiar: (v: T) => void; opciones: Record<T, string> }) {
  return (
    <nav aria-label="Secciones" className="mb-4 flex flex-wrap gap-2">
      {(Object.keys(opciones) as T[]).map((k) => (
        <button key={k} onClick={() => onCambiar(k)} aria-current={valor === k ? 'true' : undefined}
          className={`min-h-12 rounded-full px-4 font-medium ${valor === k ? 'bg-univalle-600 text-white' : 'border border-stone-500 bg-white'}`}>
          {valor === k && <Icono c="✓ " />}{opciones[k]}
        </button>
      ))}
    </nav>
  );
}
