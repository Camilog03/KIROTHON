import { Html5Qrcode } from 'html5-qrcode';
import { useEffect, useRef } from 'react';

/** Abre la cámara trasera y llama a onLeido con el texto del QR. */
export default function Escaner({ onLeido, onError }: { onLeido: (texto: string) => void; onError: (m: string) => void }) {
  const leido = useRef(onLeido);
  leido.current = onLeido;

  useEffect(() => {
    const lector = new Html5Qrcode('lector-qr');
    let activo = true;
    lector
      .start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, (t) => leido.current(t), () => {})
      .catch(() => activo && onError('No pudimos abrir la cámara. Revisa los permisos o escribe el código de 6 caracteres.'));
    return () => {
      activo = false;
      lector.isScanning ? lector.stop().then(() => lector.clear()).catch(() => {}) : lector.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div id="lector-qr" role="region" className="mx-auto w-full max-w-sm overflow-hidden rounded-xl" aria-label="Vista de la cámara para escanear el QR" />;
}
