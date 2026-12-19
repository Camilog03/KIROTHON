import { Tarjeta, Titulo } from '../ui';

export default function Privacidad() {
  return (
    <Tarjeta>
      <Titulo>Política de privacidad</Titulo>
      <div className="space-y-3 text-stone-800">
        <p>Plato Solidario Univalle trata tus datos personales conforme a la Ley 1581 de 2012 de Colombia.</p>
        <h2 className="font-bold">Qué datos guardamos</h2>
        <p>Tu correo, tu rol y, si quieres, tu nombre. Si eres estudiante, guardamos tus reservas solo para aplicar los límites de uso.</p>
        <h2 className="font-bold">Tu anonimato</h2>
        <p>Los donantes y las cafeterías nunca ven tu nombre, código estudiantil ni correo. Solo ven un código QR temporal. Bienestar Universitario solo ve estadísticas agregadas.</p>
        <h2 className="font-bold">Para qué los usamos</h2>
        <p>Para que puedas reclamar platos, enviarte avisos por correo y medir de forma anónima cuántos platos se entregan.</p>
        <h2 className="font-bold">Tus derechos</h2>
        <p>Puedes conocer, actualizar, rectificar y pedir la supresión de tus datos escribiendo a Bienestar Universitario.</p>
        <p className="text-sm text-stone-700">Texto de ejemplo para el piloto. Antes de publicar, debe ser revisado por la oficina jurídica de la universidad.</p>
      </div>
    </Tarjeta>
  );
}
