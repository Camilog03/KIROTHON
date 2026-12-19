import { useState, type FormEvent } from 'react';
import { api, fechaHora } from '../api';
import { Alerta, Boton, Campo, Cargando, Icono, NOMBRE_TIPO, Seleccion, Tarjeta, Titulo, Vacio, useCarga } from '../ui';
import { TIPOS, type AliadoPublico, type Donacion } from '../types';

export default function Donaciones() {
  const aliados = useCarga(() => api<AliadoPublico[]>('GET', '/aliados'));
  const historial = useCarga(() => api<Donacion[]>('GET', '/donaciones/mias'));
  const [aliadoId, setAliadoId] = useState('');
  const [tipo, setTipo] = useState('almuerzo');
  const [cantidad, setCantidad] = useState(1);
  const [anonimo, setAnonimo] = useState(false);
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const r = await api<{ mensaje: string }>('POST', '/donaciones', { aliadoId, tipo, cantidad, anonimo });
      setMsg({ tipo: 'ok', texto: r.mensaje });
      historial.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: (err as Error).message });
    }
  }

  return (
    <>
      <Titulo>Donar platos</Titulo>
      <Tarjeta>
        <p className="mb-3 text-stone-800">Paga los almuerzos directamente en la cafetería aliada y regístralos aquí. La cafetería confirmará el pago y los cupos quedarán disponibles para los estudiantes. <strong>La app no maneja dinero.</strong></p>
        <form onSubmit={enviar} className="space-y-4">
          <Seleccion etiqueta="Cafetería" required value={aliadoId} onChange={(e) => setAliadoId(e.target.value)}>
            <option value="">Elige una cafetería</option>
            {aliados.datos?.map((a) => <option key={a.id} value={a.id}>{a.nombre} · {a.ubicacion}</option>)}
          </Seleccion>
          <div className="grid grid-cols-2 gap-3">
            <Seleccion etiqueta="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {TIPOS.map((t) => <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>)}
            </Seleccion>
            <Campo etiqueta="¿Cuántos pagaste?" type="number" min={1} max={200} required value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
          </div>
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" className="h-5 w-5" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} />
            Donar de forma anónima (la cafetería no verá mi nombre)
          </label>
          {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
          <Boton type="submit" className="w-full">Registrar mi donación</Boton>
        </form>
      </Tarjeta>

      <h2 className="mb-3 mt-8 text-xl font-bold text-univalle-800">Mi historial</h2>
      {historial.cargando && !historial.datos && <Cargando />}
      {historial.datos?.length === 0 && (
        <Vacio icono="💛" titulo="Todavía no has dejado ningún plato pagado">
          Registra tu primera donación con el formulario de arriba. Aquí verás cómo llega a estudiantes de Univalle.
        </Vacio>
      )}
      <ul className="space-y-3">
        {historial.datos?.map((d) => (
          <li key={d.id}>
            <Tarjeta>
              <p className="font-bold">{d.cantidad} × {NOMBRE_TIPO[d.tipo]} · {d.aliado}</p>
              <p className="text-sm text-stone-700">{fechaHora(d.fecha)}{d.anonimo ? ' · Anónima' : ''}</p>
              {d.estado === 'pendiente'
                ? <p className="mt-1 text-amber-900"><Icono c="⏳" /> Pendiente de confirmación por la cafetería</p>
                : d.entregados >= d.cantidad
                  ? <p className="mt-1 font-semibold text-green-900"><Icono c="💛" /> ¡Gracias! Los {d.cantidad} {d.cantidad === 1 ? 'plato' : 'platos'} de tu donación ya llegaron a estudiantes de Univalle.</p>
                  : d.entregados === 0
                    ? <p className="mt-1 text-green-900"><Icono c="✅" /> Confirmada. Está disponible; en cuanto se entregue el primer plato lo verás aquí.</p>
                    : <p className="mt-1 text-green-900">Tu donación ya alimentó a {d.entregados} de {d.cantidad} {d.cantidad === 1 ? 'estudiante' : 'estudiantes'} <Icono c="💛" /></p>}
              {d.estado === 'confirmada' && (
                <div className="mt-2 h-2 rounded-full bg-stone-200" role="progressbar" aria-valuemin={0} aria-valuemax={d.cantidad} aria-valuenow={d.entregados} aria-valuetext={`${d.entregados} de ${d.cantidad} entregados`} aria-label="Cupos entregados">
                  <div className="h-2 rounded-full bg-green-700" style={{ width: `${(d.entregados / d.cantidad) * 100}%` }} />
                </div>
              )}
            </Tarjeta>
          </li>
        ))}
      </ul>
    </>
  );
}
