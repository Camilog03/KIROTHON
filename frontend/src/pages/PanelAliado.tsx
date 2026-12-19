import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, fechaHora, horaDeHoyAIso, rango } from '../api';
import { useAuth } from '../auth';
import Escaner from '../Escaner';
import { Alerta, Boton, Campo, Cargando, Icono, NOMBRE_TIPO, Secciones, Seleccion, Tarjeta, Titulo, Vacio, useCarga } from '../ui';
import { TIPOS, type Cupo } from '../types';

type Pestana = 'validar' | 'publicar' | 'donaciones' | 'cupos';
interface Resultado { valido: boolean; mensaje: string }
interface Pendiente { id: string; tipo: string; cantidad: number; fecha: string; donante: string | null }

export default function PanelAliado() {
  const { usuario } = useAuth();
  const [pestana, setPestana] = useState<Pestana>('validar');
  const estado = usuario?.aliado?.estado;

  if (estado && estado !== 'aprobado') {
    return (
      <>
        <Titulo>{usuario?.aliado?.nombre}</Titulo>
        <Alerta tipo="info">
          {estado === 'pendiente' ? 'Tu cafetería está pendiente de aprobación por Bienestar Universitario. Te avisaremos por correo.' : 'Tu cafetería no fue aprobada. Comunícate con Bienestar Universitario.'}
        </Alerta>
      </>
    );
  }

  const nombres: Record<Pestana, string> = { validar: 'Validar entrega', publicar: 'Publicar cupos', donaciones: 'Donaciones', cupos: 'Mis cupos' };
  return (
    <>
      <Titulo>{usuario?.aliado?.nombre}</Titulo>
      <Secciones valor={pestana} onCambiar={setPestana} opciones={nombres} />
      {pestana === 'validar' && <Validar />}
      {pestana === 'publicar' && <Publicar />}
      {pestana === 'donaciones' && <DonacionesPendientes />}
      {pestana === 'cupos' && <MisCupos onPublicar={() => setPestana('publicar')} />}
    </>
  );
}

/** Resultado a pantalla casi completa: se lee rápido en una fila con gente. */
function ResultadoGrande({ res, onCerrar }: { res: Resultado; onCerrar: () => void }) {
  // Al cerrarse, el foco vuelve al elemento que lo tenía antes de abrir el resultado.
  const previo = useRef<Element | null>(document.activeElement);
  useEffect(() => () => { const el = previo.current as HTMLElement | null; if (el?.isConnected) el.focus(); }, []);
  useEffect(() => {
    const t = setTimeout(onCerrar, 3000);
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => { clearTimeout(t); window.removeEventListener('keydown', tecla); };
  }, [onCerrar]);
  const motivo = res.mensaje.replace(/^❌\s*/, '');
  return (
    <div role="alertdialog" aria-modal="true" aria-label={res.valido ? 'Código válido' : 'Código no válido'}
      className={`fixed inset-0 z-50 flex ${res.valido ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-stone-900'}`}>
      <button autoFocus onClick={onCerrar} className="flex w-full flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="text-5xl font-extrabold sm:text-6xl">{res.valido ? res.mensaje : '⚠️ No válido'}</span>
        {!res.valido && <span className="text-2xl font-semibold">{motivo}</span>}
        <span className="mt-6 text-base">Toca para cerrar · vuelve al escáner en 3 segundos</span>
      </button>
    </div>
  );
}

function Validar() {
  const [codigo, setCodigo] = useState('');
  const [camara, setCamara] = useState(false);
  const [volverACamara, setVolverACamara] = useState(false);
  const [res, setRes] = useState<Resultado | null>(null);
  const [ultimo, setUltimo] = useState<Resultado | null>(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function validar(texto: string) {
    if (ocupado) return;
    setOcupado(true);
    setError('');
    setVolverACamara(camara);
    try {
      setRes(await api<Resultado>('POST', '/aliado/validar', { codigo: texto }));
      setCamara(false);
      setCodigo('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  // Al cerrar (toque o 3 s) vuelve al escáner si se estaba usando la cámara.
  const cerrar = () => {
    setUltimo(res);
    setRes(null);
    if (volverACamara) setCamara(true);
  };

  return (
    <Tarjeta>
      {res && <ResultadoGrande res={res} onCerrar={cerrar} />}
      {camara ? (
        <>
          <Escaner onLeido={validar} onError={(m) => { setError(m); setCamara(false); }} />
          <Boton variante="secundario" className="mt-3 w-full" onClick={() => setCamara(false)}>Cerrar cámara</Boton>
        </>
      ) : (
        <Boton className="w-full" onClick={() => setCamara(true)}><Icono c="📷" /> Escanear QR</Boton>
      )}
      {ultimo && (
        <p role="status" className="mt-3 rounded-xl bg-stone-100 px-3 py-2 text-sm">
          Último resultado: <strong>{ultimo.valido ? ultimo.mensaje : `⚠️ No válido: ${ultimo.mensaje.replace(/^❌\s*/, '')}`}</strong>
        </p>
      )}
      <form className="mt-4 space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); validar(codigo); }}>
        <Campo etiqueta="O escribe el código de 6 caracteres" maxLength={6} autoCapitalize="characters" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} className="font-mono" />
        <Boton type="submit" variante="secundario" className="w-full" disabled={codigo.length !== 6 || ocupado}>Validar código</Boton>
      </form>
      {error && <div className="mt-3"><Alerta>{error}</Alerta></div>}
    </Tarjeta>
  );
}

function Publicar() {
  const [f, setF] = useState({ tipo: 'almuerzo', cantidad: 5, descripcion: '', origen: 'excedente', inicio: '15:00', fin: '16:00' });
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api('POST', '/aliado/cupos', { tipo: f.tipo, cantidad: f.cantidad, descripcion: f.descripcion, origen: f.origen, inicio: horaDeHoyAIso(f.inicio), fin: horaDeHoyAIso(f.fin) });
      setMsg({ tipo: 'ok', texto: 'Listo, los cupos ya están publicados.' });
    } catch (err) {
      setMsg({ tipo: 'error', texto: (err as Error).message });
    }
  }

  return (
    <Tarjeta>
      <form onSubmit={enviar} className="space-y-4">
        <Seleccion etiqueta="¿Qué publicas?" value={f.origen} onChange={(e) => setF({ ...f, origen: e.target.value })}>
          <option value="excedente">Excedentes del día (comida que sobró)</option>
          <option value="donacion">Cupos solidarios</option>
        </Seleccion>
        <div className="grid grid-cols-2 gap-3">
          <Seleccion etiqueta="Tipo" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
            {TIPOS.map((t) => <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>)}
          </Seleccion>
          <Campo etiqueta="Cantidad" type="number" min={1} max={500} required value={f.cantidad} onChange={(e) => setF({ ...f, cantidad: Number(e.target.value) })} />
        </div>
        <Campo etiqueta="Descripción del plato (opcional)" maxLength={200} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Recogida desde" type="time" required value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} />
          <Campo etiqueta="Hasta" type="time" required value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} />
        </div>
        {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
        <Boton type="submit" className="w-full">Publicar</Boton>
      </form>
    </Tarjeta>
  );
}

function DonacionesPendientes() {
  const { datos, cargando, error, recargar } = useCarga(() => api<Pendiente[]>('GET', '/aliado/donaciones/pendientes'));
  const [elegida, setElegida] = useState('');
  const [inicio, setInicio] = useState('12:00');
  const [fin, setFin] = useState('14:00');
  const [msg, setMsg] = useState('');

  async function confirmar(id: string) {
    setMsg('');
    try {
      await api('POST', `/aliado/donaciones/${id}/confirmar`, { inicio: horaDeHoyAIso(inicio), fin: horaDeHoyAIso(fin) });
      setElegida('');
      recargar();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  if (cargando && !datos) return <Cargando />;
  return (
    <>
      {error && <Alerta>{error}</Alerta>}
      {datos?.length === 0 && (
        <Vacio icono="💛" titulo="No tienes donaciones por confirmar por ahora">
          Cuando un donante registre una donación en tu cafetería, aparecerá aquí para que confirmes el pago.
        </Vacio>
      )}
      <ul className="space-y-3">
        {datos?.map((d) => (
          <li key={d.id}>
            <Tarjeta>
              <p className="font-bold">{d.cantidad} × {NOMBRE_TIPO[d.tipo]}</p>
              <p className="text-sm text-stone-700">{d.donante ?? 'Donante anónimo'} · {fechaHora(d.fecha)}</p>
              {elegida === d.id ? (
                <div className="mt-3 space-y-3">
                  <p className="text-sm">Confirma que recibiste el pago y define cuándo se pueden recoger:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Campo etiqueta="Desde" type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} />
                    <Campo etiqueta="Hasta" type="time" value={fin} onChange={(e) => setFin(e.target.value)} />
                  </div>
                  {msg && <Alerta>{msg}</Alerta>}
                  <Boton className="w-full" onClick={() => confirmar(d.id)}>Confirmar pago recibido</Boton>
                </div>
              ) : (
                <Boton className="mt-3 w-full" aria-label={`Confirmar donación de ${d.cantidad} ${NOMBRE_TIPO[d.tipo]}`} onClick={() => setElegida(d.id)}>Confirmar donación</Boton>
              )}
            </Tarjeta>
          </li>
        ))}
      </ul>
    </>
  );
}

function MisCupos({ onPublicar }: { onPublicar: () => void }) {
  const { datos, cargando, error, recargar } = useCarga(() => api<Cupo[]>('GET', '/aliado/cupos'));
  const [msg, setMsg] = useState('');

  async function reabrir(c: Cupo) {
    setMsg('');
    try {
      await api('POST', `/aliado/cupos/${c.id}/reabrir`, { inicio: new Date().toISOString(), fin: horaDeHoyAIso('23:59') });
      recargar();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  if (cargando && !datos) return <Cargando />;
  return (
    <>
      {error && <Alerta>{error}</Alerta>}
      {msg && <Alerta>{msg}</Alerta>}
      {datos?.length === 0 && (
        <Vacio icono="🍽️" titulo="Todavía no has publicado cupos">
          <p className="mb-3">Publica los excedentes del día o tus cupos solidarios, y ayúdanos a que ningún plato se desperdicie.</p>
          <Boton onClick={onPublicar}>Publicar cupos</Boton>
        </Vacio>
      )}
      <ul className="space-y-3">
        {datos?.map((c) => {
          const vencido = new Date(c.fin) <= new Date();
          return (
            <li key={c.id}>
              <Tarjeta>
                <p className="font-bold">{NOMBRE_TIPO[c.tipo]} · {c.cantidadDisponible} de {c.cantidadTotal} disponibles</p>
                <p className="text-sm text-stone-700">{c.origen === 'excedente' ? 'Excedente' : 'Cupo solidario'} · {rango(c.inicio, c.fin)}{vencido ? ' · Horario terminado' : ''}</p>
                {vencido && c.origen === 'donacion' && c.cantidadDisponible > 0 && (
                  <Boton variante="secundario" className="mt-2" aria-label={`Reabrir hasta las 11:59 p.m. de hoy: ${NOMBRE_TIPO[c.tipo]}, ${c.cantidadDisponible} disponibles`} onClick={() => reabrir(c)}>Reabrir hasta las 11:59 p.m. de hoy</Boton>
                )}
              </Tarjeta>
            </li>
          );
        })}
      </ul>
    </>
  );
}
