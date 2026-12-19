import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { CLASE_ENLACE, Icono } from '../ui';

interface Impacto { platosEntregadosMes: number; cafeteriasAliadas: number }

const PASOS = [
  { icono: '💛', texto: 'Un profesor, egresado o compañero deja almuerzos pagados en una cafetería del campus.' },
  { icono: '📱', texto: 'El estudiante reclama su plato desde el celular y recibe un código QR.' },
  { icono: '🍽️', texto: 'Lo recoge en la cafetería. Nadie sabe quién es.' },
];

const PRIVACIDAD = [
  'La cafetería solo ve un código QR temporal, nunca tu nombre.',
  'Quien dona no sabe quién recibe su plato. Solo ve cuántos se entregaron.',
  'Ni la cafetería ni el donante ven tu correo ni tu código estudiantil.',
];

const boton = 'flex min-h-14 items-center justify-center rounded-xl px-6 py-3 text-lg font-bold';

export default function Portada() {
  const [impacto, setImpacto] = useState<Impacto | null>(null);

  // Si falla, el contador simplemente no se muestra.
  useEffect(() => {
    api<Impacto>('GET', '/impacto').then(setImpacto).catch(() => setImpacto(null));
  }, []);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-univalle-50 p-6 text-center sm:p-10">
        <h1 className="text-3xl font-extrabold leading-tight text-univalle-800 sm:text-4xl">
          Ningún estudiante de Univalle debería estudiar con hambre.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-stone-800">
          Conectamos de forma digna y anónima a estudiantes con almuerzos donados por la comunidad universitaria.
        </p>
        <div className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:max-w-xl sm:flex-row">
          <Link to="/registro?rol=estudiante" className={`${boton} flex-1 bg-univalle-600 text-white hover:bg-univalle-700`}>
            Necesito un plato
          </Link>
          <Link to="/registro?rol=donante" className={`${boton} flex-1 border-2 border-univalle-600 bg-white text-univalle-800 hover:bg-univalle-100`}>
            Quiero donar
          </Link>
        </div>
        <p className="mt-4 text-sm">
          ¿Ya tienes cuenta? <Link to="/entrar" className={CLASE_ENLACE}>Entrar</Link>
        </p>
        {impacto && (
          <p className="mt-6 inline-block rounded-full bg-white px-5 py-2 font-semibold text-univalle-800 shadow-sm">
            {impacto.platosEntregadosMes > 0 ? (
              <><Icono c="🍽️" /> {impacto.platosEntregadosMes} {impacto.platosEntregadosMes === 1 ? 'plato entregado' : 'platos entregados'} este mes en {impacto.cafeteriasAliadas} {impacto.cafeteriasAliadas === 1 ? 'cafetería aliada' : 'cafeterías aliadas'}</>
            ) : (
              <><Icono c="🌱" /> Estamos empezando: este mes puedes ser de los primeros en compartir un plato.</>
            )}
          </p>
        )}
      </section>

      <section aria-labelledby="como-funciona">
        <h2 id="como-funciona" className="mb-4 text-2xl font-bold text-univalle-800">¿Cómo funciona?</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {PASOS.map((p, i) => (
            <li key={i} className="rounded-2xl border border-stone-300 bg-white p-5">
              <p className="text-4xl" aria-hidden="true">{p.icono}</p>
              <p className="mt-2 text-sm font-bold text-univalle-700">Paso {i + 1}</p>
              <p className="mt-1 text-stone-900">{p.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="privacidad" className="rounded-2xl border border-stone-300 bg-white p-6">
        <h2 id="privacidad" className="mb-3 text-2xl font-bold text-univalle-800">Tu privacidad es lo primero</h2>
        <ul className="space-y-2">
          {PRIVACIDAD.map((t) => (
            <li key={t} className="flex gap-2"><span aria-hidden="true">🔒</span><span>{t}</span></li>
          ))}
        </ul>
      </section>

      <footer className="border-t border-stone-300 pt-4 text-center text-sm text-stone-700">
        <p>Proyecto estudiantil · Universidad del Valle · Cali</p>
        <p className="mt-1"><Link to="/privacidad" className={CLASE_ENLACE}>Política de privacidad</Link></p>
      </footer>
    </div>
  );
}
