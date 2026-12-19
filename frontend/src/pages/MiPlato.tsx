import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, hora, rango } from '../api';
import { Alerta, Boton, Cargando, NOMBRE_TIPO, Tarjeta, Titulo, useCarga } from '../ui';
import type { Reserva } from '../types';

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
        <Tarjeta className="text-center">
          <p className="mb-3">No tienes ningún plato reservado.</p>
          <Link to="/platos" className="inline-block min-h-12 rounded-xl bg-univalle-600 px-5 py-3 font-semibold text-white">Ver platos disponibles</Link>
        </Tarjeta>
      </>
    );
  }

  return (
    <>
      <Titulo>Tu plato está reservado</Titulo>
      <Tarjeta className="text-center">
        <p className="text-lg font-bold">{NOMBRE_TIPO[r.plato.tipo]} · {r.plato.aliado}</p>
        <p className="text-stone-700">📍 {r.plato.ubicacion}</p>
        <p className="mb-3 text-stone-700">🕒 Recoge de {rango(r.plato.inicio, r.plato.fin)} (vence a las {hora(r.expiraEn)})</p>
        {imagen && <img src={imagen} alt="Código QR para recoger tu plato" className="mx-auto h-64 w-64" />}
        <p className="mt-3 text-sm text-stone-700">¿No funciona el QR? Dile este código a la persona de la cafetería:</p>
        <p className="font-mono text-4xl font-bold tracking-[0.3em]" aria-label={`Código ${r.codigoCorto.split('').join(' ')}`}>{r.codigoCorto}</p>
      </Tarjeta>
      <div className="mt-4">
        {confirmando ? (
          <Tarjeta>
            <p className="mb-3">¿Seguro que quieres cancelar? El plato quedará libre para otra persona.</p>
            <div className="flex gap-3">
              <Boton variante="peligro" onClick={cancelar} className="flex-1">Sí, cancelar</Boton>
              <Boton variante="secundario" onClick={() => setConfirmando(false)} className="flex-1">Mantener</Boton>
            </div>
          </Tarjeta>
        ) : (
          <Boton variante="secundario" className="w-full" onClick={() => setConfirmando(true)}>Ya no puedo ir, cancelar</Boton>
        )}
      </div>
    </>
  );
}
