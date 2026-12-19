import { useEffect, useState } from 'react';
import { api, descargarCsv } from '../api';
import { Alerta, Boton, Campo, Cargando, Tarjeta, Titulo, Vacio, useCarga } from '../ui';

type Pestana = 'aliados' | 'limites' | 'estadisticas';
interface Aliado { id: string; nombre: string; ubicacion: string; horario: string; estado: string; correo: string }
interface Stats {
  datosDemo: boolean;
  entregadosHoy: number; entregadosSemana: number; entregadosMes: number;
  cuposDonados: number; cuposDonadosUsados: number; cuposVencidosSinUsar: number;
  entregadosPorDia: { dia: string; entregados: number }[];
  demandaPorHora: { hora: number; reservas: number }[];
  cafeteriasMasActivas: { cafeteria: string; entregados: number }[];
}

export default function PanelAdmin() {
  const [p, setP] = useState<Pestana>('estadisticas');
  const stats = useCarga(() => api<Stats>('GET', '/admin/estadisticas'));
  const nombres: Record<Pestana, string> = { estadisticas: 'Estadísticas', aliados: 'Aliados', limites: 'Límites de uso' };
  return (
    <>
      <Titulo>Bienestar Universitario</Titulo>
      {stats.datos?.datosDemo && (
        <div className="mb-4">
          <Alerta tipo="info"><strong>Datos de demostración.</strong> Las cifras, cafeterías e historial de este panel son ficticios y se crearon para la presentación.</Alerta>
        </div>
      )}
      <div role="tablist" aria-label="Secciones" className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(nombres) as Pestana[]).map((k) => (
          <button key={k} role="tab" aria-selected={p === k} onClick={() => setP(k)}
            className={`min-h-11 rounded-full px-4 font-medium ${p === k ? 'bg-univalle-600 text-white' : 'border border-stone-500 bg-white'}`}>{nombres[k]}</button>
        ))}
      </div>
      {p === 'estadisticas' && <Estadisticas s={stats.datos} cargando={stats.cargando} error={stats.error} />}
      {p === 'aliados' && <Aliados />}
      {p === 'limites' && <Limites />}
    </>
  );
}

function Aliados() {
  const { datos, cargando, error, recargar } = useCarga(() => api<Aliado[]>('GET', '/admin/aliados'));
  async function decidir(id: string, accion: 'aprobar' | 'rechazar') {
    await api('POST', `/admin/aliados/${id}/${accion}`);
    recargar();
  }
  if (cargando && !datos) return <Cargando />;
  const etiqueta: Record<string, string> = { pendiente: '⏳ Pendiente', aprobado: '✅ Aprobada', rechazado: '⛔ Rechazada' };
  return (
    <>
      {error && <Alerta>{error}</Alerta>}
      {datos?.length === 0 && <Vacio icono="☕" titulo="Todavía no hay cafeterías registradas">Cuando una cafetería se registre, aparecerá aquí para que la apruebes.</Vacio>}
      <ul className="space-y-3">
        {datos?.map((a) => (
          <li key={a.id}>
            <Tarjeta>
              <p className="font-bold">{a.nombre} <span className="ml-2 text-sm font-normal">{etiqueta[a.estado]}</span></p>
              <p className="text-sm text-stone-700">{a.ubicacion} · {a.horario}</p>
              <p className="text-sm text-stone-700">{a.correo}</p>
              <div className="mt-2 flex gap-2">
                {a.estado !== 'aprobado' && <Boton onClick={() => decidir(a.id, 'aprobar')}>Aprobar</Boton>}
                {a.estado !== 'rechazado' && <Boton variante="peligro" onClick={() => decidir(a.id, 'rechazar')}>Rechazar</Boton>}
              </div>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </>
  );
}

const ETIQUETAS: Record<string, string> = {
  limite_diario_almuerzo: 'Almuerzos por estudiante al día',
  limite_diario_desayuno: 'Desayunos por estudiante al día',
  limite_diario_refrigerio: 'Refrigerios por estudiante al día',
  limite_diario_mercado: 'Mercados por estudiante al día',
  max_reservas_activas: 'Reservas activas a la vez',
  umbral_no_recogidas: 'Reservas sin recoger al mes para enviar el recordatorio',
};

function Limites() {
  const { datos, error } = useCarga(() => api<Record<string, number>>('GET', '/admin/limites'));
  const [v, setV] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  useEffect(() => { if (datos) setV(datos); }, [datos]);

  async function guardar() {
    try {
      setV(await api('PUT', '/admin/limites', v));
      setMsg({ tipo: 'ok', texto: 'Límites guardados.' });
    } catch (e) {
      setMsg({ tipo: 'error', texto: (e as Error).message });
    }
  }
  if (!datos) return error ? <Alerta>{error}</Alerta> : <Cargando />;
  return (
    <Tarjeta>
      <div className="space-y-4">
        {Object.keys(ETIQUETAS).map((k) => (
          <Campo key={k} etiqueta={ETIQUETAS[k]!} type="number" min={0} max={50} value={v[k] ?? 0} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} />
        ))}
        {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
        <Boton className="w-full" onClick={guardar}>Guardar límites</Boton>
      </div>
    </Tarjeta>
  );
}

function Estadisticas({ s, cargando, error }: { s: Stats | null; cargando: boolean; error: string }) {
  if (cargando && !s) return <Cargando />;
  if (!s) return <Alerta>{error}</Alerta>;
  const maxHora = Math.max(1, ...s.demandaPorHora.map((h) => h.reservas));
  const Dato = ({ n, t }: { n: number; t: string }) => (
    <Tarjeta className="text-center"><p className="text-3xl font-bold text-univalle-800">{n}</p><p className="text-sm text-stone-700">{t}</p></Tarjeta>
  );
  return (
    <div className="space-y-6">
      <p className="text-sm text-stone-700">Cifras agregadas y anónimas. No es posible ver qué estudiante reclamó qué plato.</p>
      <div className="grid grid-cols-3 gap-3">
        <Dato n={s.entregadosHoy} t="Entregados hoy" />
        <Dato n={s.entregadosSemana} t="Esta semana" />
        <Dato n={s.entregadosMes} t="Este mes" />
        <Dato n={s.cuposDonados} t="Cupos donados" />
        <Dato n={s.cuposDonadosUsados} t="Donados usados" />
        <Dato n={s.cuposVencidosSinUsar} t="Vencidos sin usar" />
      </div>
      <Tarjeta>
        <h2 className="mb-2 font-bold">Horarios de mayor demanda</h2>
        {s.demandaPorHora.length === 0 && <p className="text-stone-700">Aún no hay reservas para mostrar. Aparecerán cuando los estudiantes empiecen a reclamar platos.</p>}
        <ul className="space-y-1">
          {s.demandaPorHora.map((h) => (
            <li key={h.hora} className="flex items-center gap-2 text-sm">
              <span className="w-14">{h.hora}:00</span>
              <span className="h-4 rounded bg-univalle-600" style={{ width: `${(h.reservas / maxHora) * 70}%` }} />
              <span>{h.reservas}</span>
            </li>
          ))}
        </ul>
      </Tarjeta>
      <Tarjeta>
        <h2 className="mb-2 font-bold">Cafeterías más activas</h2>
        {s.cafeteriasMasActivas.length === 0 && <p className="text-stone-700">Aún no hay entregas registradas. Aparecerán cuando una cafetería valide su primer plato.</p>}
        <ol className="list-decimal pl-5">{s.cafeteriasMasActivas.map((c) => <li key={c.cafeteria}>{c.cafeteria}: {c.entregados} entregas</li>)}</ol>
      </Tarjeta>
      <Boton variante="secundario" className="w-full" onClick={() => descargarCsv('/admin/estadisticas.csv', 'estadisticas.csv')}>⬇️ Exportar a CSV</Boton>
    </div>
  );
}
