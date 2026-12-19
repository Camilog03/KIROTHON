import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

export function Boton({ variante = 'primario', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'peligro' }) {
  const estilos = {
    primario: 'bg-emerald-700 text-white hover:bg-emerald-800',
    secundario: 'bg-white text-emerald-800 border border-emerald-700 hover:bg-emerald-50',
    peligro: 'bg-white text-red-800 border border-red-700 hover:bg-red-50',
  }[variante];
  return <button {...p} className={`min-h-12 rounded-xl px-5 py-2 font-semibold disabled:opacity-50 ${estilos} ${className}`} />;
}

export function Campo({ etiqueta, ayuda, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-800">{etiqueta}</span>
      <input {...p} className="min-h-12 w-full rounded-xl border border-stone-400 bg-white px-3 py-2" />
      {ayuda && <span className="mt-1 block text-sm text-stone-700">{ayuda}</span>}
    </label>
  );
}

export function Seleccion({ etiqueta, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { etiqueta: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-800">{etiqueta}</span>
      <select {...p} className="min-h-12 w-full rounded-xl border border-stone-400 bg-white px-3 py-2">{children}</select>
    </label>
  );
}

export function Alerta({ tipo = 'error', children }: { tipo?: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const c = { error: 'bg-red-50 border-red-700 text-red-900', ok: 'bg-emerald-50 border-emerald-700 text-emerald-900', info: 'bg-sky-50 border-sky-700 text-sky-900' }[tipo];
  return <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-xl border-l-4 p-3 text-sm ${c}`}>{children}</div>;
}

export const Tarjeta = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-stone-300 bg-white p-4 shadow-sm ${className}`}>{children}</section>
);

export const Cargando = () => <p role="status" className="py-8 text-center text-stone-700">Cargando…</p>;

export const Titulo = ({ children }: { children: ReactNode }) => <h1 className="mb-4 text-2xl font-bold text-emerald-900">{children}</h1>;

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
