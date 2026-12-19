import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, rango } from '../api';
import { useAuth } from '../auth';
import { Alerta, Boton, Cargando, Icono, NOMBRE_TIPO, Seleccion, Tarjeta, Titulo, useCarga } from '../ui';
import { TIPOS, type AliadoPublico, type Cupo, type Reserva } from '../types';

export default function Platos() {
  const nav = useNavigate();
  const { usuario, refrescar } = useAuth();
  const [tipo, setTipo] = useState('');
  const [aliadoId, setAliadoId] = useState('');
  const [error, setError] = useState('');
  const [reclamando, setReclamando] = useState('');

  const aliados = useCarga(() => api<AliadoPublico[]>('GET', '/aliados'));
  const mia = useCarga(() => api<{ reserva: Reserva | null }>('GET', '/reservas/mia'));
  const lista = useCarga(() => {
    const q = new URLSearchParams();
    if (tipo) q.set('tipo', tipo);
    if (aliadoId) q.set('aliadoId', aliadoId);
    return api<Cupo[]>('GET', `/cupos?${q}`);
  }, [tipo, aliadoId]);

  async function reclamar(id: string) {
    setError('');
    setReclamando(id);
    try {
      await api('POST', `/cupos/${id}/reservas`);
      nav('/mi-plato');
    } catch (e) {
      setError((e as Error).message);
      lista.recargar();
    } finally {
      setReclamando('');
    }
  }

  async function avisarme(valor: boolean) {
    await api('PUT', '/me/notificaciones', { cupos: valor });
    await refrescar();
  }

  return (
    <>
      <Titulo>Platos disponibles hoy</Titulo>
      {mia.datos?.reserva && (
        <div className="mb-4"><Alerta tipo="info">Ya tienes un plato reservado. <Link to="/mi-plato" className="font-semibold underline">Ver mi código</Link></Alerta></div>
      )}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Seleccion etiqueta="Tipo de comida" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos</option>
          {TIPOS.map((t) => <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>)}
        </Seleccion>
        <Seleccion etiqueta="Cafetería" value={aliadoId} onChange={(e) => setAliadoId(e.target.value)}>
          <option value="">Todas</option>
          {aliados.datos?.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </Seleccion>
      </div>
      {error && <div className="mb-4"><Alerta>{error}</Alerta></div>}
      {lista.cargando && !lista.datos && <Cargando />}
      {lista.error && <Alerta>{lista.error}</Alerta>}

      {lista.datos?.length === 0 && (
        <Tarjeta className="text-center">
          <p className="text-lg font-semibold">Por ahora no hay platos disponibles <Icono c="🌱" /></p>
          <p className="my-2 text-stone-700">Aparecen nuevos cupos durante el día. Si quieres, te avisamos por correo.</p>
          <Boton variante={usuario?.notifCupos ? 'secundario' : 'primario'} onClick={() => avisarme(!usuario?.notifCupos)}>
            {usuario?.notifCupos ? 'Dejar de avisarme' : 'Avisarme cuando haya platos'}
          </Boton>
        </Tarjeta>
      )}

      <ul className="space-y-3" aria-live="polite">
        {lista.datos?.map((c) => (
          <li key={c.id}>
            <Tarjeta>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{NOMBRE_TIPO[c.tipo]} · {c.aliado.nombre}</h2>
                  {c.descripcion && <p className="text-stone-800">{c.descripcion}</p>}
                  <p className="text-sm text-stone-700"><Icono c="📍" /> {c.aliado.ubicacion}</p>
                  <p className="text-sm text-stone-700"><Icono c="🕒" /> Recoge de {rango(c.inicio, c.fin)}</p>
                </div>
                <p className="shrink-0 rounded-full bg-univalle-100 px-3 py-1 text-sm font-semibold text-univalle-800">{c.cantidadDisponible} {c.cantidadDisponible === 1 ? 'cupo' : 'cupos'}</p>
              </div>
              <Boton className="mt-3 w-full" disabled={!!reclamando} onClick={() => reclamar(c.id)}>
                {reclamando === c.id ? 'Reservando…' : 'Reclamar mi plato'}
              </Boton>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </>
  );
}
