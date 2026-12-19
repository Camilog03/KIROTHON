import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, hora, rango } from '../api';
import { Alerta, Boton, Cargando, Icono, NOMBRE_TIPO, Tarjeta, Titulo, Vacio, useCarga } from '../ui';
import type { Reserva } from '../types';

const minutosHasta = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 60_000));

/** Minutos que faltan, actualizados una vez por minuto. */
function useMinutosRestantes(expiraEn: string) {
  const [min, setMin] = useState(() => minutosHasta(expiraEn));
  useEffect(() => {
    setMin(minutosHasta(expiraEn));
    const id = setInterval(() => setMin(minutosHasta(expiraEn)), 60_000);
    return () => clearInterval(id);
  }, [expiraEn]);
  return min;
}

const formatoTiempo = (min: number) => {
  if (min <= 0) return '0 min';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? (m > 0 ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};

function CuentaRegresiva({ expiraEn }: { expiraEn: string }) {
  const min = useMinutosRestantes(expiraEn);
  const urgente = min > 0 && min < 30;
  // La región en vivo solo cambia al cruzar 30 y 10 minutos: así no se anuncia cada minuto.
  const aviso = min === 0 ? 'Tu reserva venció.' : min <= 10 ? 'Quedan 10 minutos o menos para recoger tu plato.' : min <= 30 ? 'Quedan 30 minutos o menos para recoger tu plato.' : '';
  return (
    <div className="mt-3">
      <p className={`inline-block rounded-xl px-4 py-2 font-semibold ${urgente ? 'border-l-4 border-amber-700 bg-amber-50 text-amber-900' : 'text-stone-800'}`}>
        <span aria-hidden="true">{urgente ? '⏰ ' : '🕒 '}</span>
        {min === 0 ? 'Tu reserva ya venció. Puedes reclamar otro plato cuando quieras' : `Te quedan ${formatoTiempo(min)} para recogerlo`}
        {urgente && <span> · ¡Ya casi!</span>}
      </p>
      <p className="sr-only" aria-live="polite">{aviso}</p>
    </div>
  );
}

export default function MiPlato() {
  const { datos, error, cargando, recargar } = useCarga(() => api<{ reserva: Reserva | null }>('GET', '/reservas/mia'));
  const [imagen, setImagen] = useState('');
  const [aviso, setAviso] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const r = datos?.reserva;

  useEffect(() => {
    if (r) QRCode.toDataURL(r.qr, { width: 280, margin: 2, errorCorrectionLevel: 'M' }).then(setImagen);
  }, [r]);

  async function cancelar() {
    const res = await api<{ mensaje: string }>('DELETE', `/reservas/${r!.id}`);
    setAviso(res.mensaje);
    setConfirmando(false);
    recargar();
  }

  if (cargando && !datos) return <Cargando />;
  if (error) return <Alerta>{error}</Alerta>;

  if (!r) {
    return (
      <>
        <Titulo>Mi plato</Titulo>
        {aviso && <div className="mb-4"><Alerta tipo="ok">{aviso}</Alerta></div>}
        <Vacio icono="🍽️" titulo="Aún no tienes un plato reservado">
          <p className="mb-3">Cuando quieras, mira qué hay disponible hoy. Reclamarlo toma un par de toques.</p>
          <Link to="/platos" className="inline-block min-h-12 rounded-xl bg-univalle-600 px-5 py-3 font-semibold text-white hover:bg-univalle-700">Ver platos disponibles</Link>
        </Vacio>
      </>
    );
  }

  return (
    <>
      <Titulo>Tu plato está reservado</Titulo>
      <Tarjeta className="text-center">
        <p className="text-lg font-bold">{NOMBRE_TIPO[r.plato.tipo]} · {r.plato.aliado}</p>
        <p className="text-stone-700"><Icono c="📍" /> {r.plato.ubicacion}</p>
        <p className="mb-3 text-stone-700">Recoge de {rango(r.plato.inicio, r.plato.fin)} (vence a las {hora(r.expiraEn)})</p>
        {imagen && <img src={imagen} alt="Código QR para recoger tu plato" className="mx-auto h-64 w-64" />}
        <CuentaRegresiva expiraEn={r.expiraEn} />
        <p className="mt-3 text-sm text-stone-700">¿No funciona el QR? Dile este código a la persona de la cafetería:</p>
        <p className="font-mono text-4xl font-bold tracking-[0.3em]">
          <span aria-hidden="true">{r.codigoCorto}</span>
          <span className="sr-only">{r.codigoCorto.split('').join(' ')}</span>
        </p>
      </Tarjeta>
      <div className="mt-4">
        {confirmando ? (
          <Tarjeta>
            <p className="mb-3">¿Seguro que quieres cancelar? El plato quedará libre para otra persona.</p>
            <div className="flex gap-3">
              <Boton variante="peligro" onClick={cancelar} className="flex-1">Sí, cancelar</Boton>
              <Boton variante="secundario" autoFocus onClick={() => setConfirmando(false)} className="flex-1">Mantener</Boton>
            </div>
          </Tarjeta>
        ) : (
          <Boton variante="secundario" className="w-full" onClick={() => setConfirmando(true)}>Ya no puedo ir, cancelar</Boton>
        )}
      </div>
    </>
  );
}
