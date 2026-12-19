import { useEffect, useRef } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { Cargando } from './ui';
import type { Rol } from './types';
import Login from './pages/Login';
import Portada from './pages/Portada';
import Registro from './pages/Registro';
import Privacidad from './pages/Privacidad';
import Platos from './pages/Platos';
import MiPlato from './pages/MiPlato';
import Donaciones from './pages/Donaciones';
import PanelAliado from './pages/PanelAliado';
import PanelAdmin from './pages/PanelAdmin';

const INICIO: Record<Rol, string> = { estudiante: '/platos', donante: '/donaciones', aliado: '/aliado', admin: '/admin' };

function Protegida({ rol, children }: { rol: Rol; children: JSX.Element }) {
  const { usuario, cargando } = useAuth();
  if (cargando) return <Cargando />;
  if (!usuario) return <Navigate to="/entrar" replace />;
  if (usuario.rol !== rol) return <Navigate to={INICIO[usuario.rol]} replace />;
  return children;
}

function Inicio() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <Cargando />;
  return usuario ? <Navigate to={INICIO[usuario.rol]} replace /> : <Portada />;
}

function Menu() {
  const { usuario, salir } = useAuth();
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-12 items-center rounded-lg px-2 text-sm font-medium sm:px-3 ${isActive ? 'bg-univalle-900' : 'hover:bg-univalle-700'}`;
  return (
    <header className="sobre-rojo bg-univalle-600 text-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-1 sm:px-4">
        <Link to="/" className="flex min-h-12 min-w-0 items-center gap-2" aria-label="Plato Solidario Univalle, ir al inicio">
          <img src="/icon.svg" alt="" className="h-9 w-9 shrink-0 rounded-lg" />
          <span className="flex flex-col leading-tight">
            <span className="whitespace-nowrap text-base font-bold">Plato Solidario</span>
            <span className="text-xs">Univalle</span>
          </span>
        </Link>
        <nav aria-label="Principal" className="flex shrink-0 items-center">
          {usuario?.rol === 'estudiante' && (<>
            <NavLink to="/platos" className={enlace}>Platos</NavLink>
            <NavLink to="/mi-plato" className={enlace}>Mi plato</NavLink>
          </>)}
          {usuario?.rol === 'donante' && <NavLink to="/donaciones" className={enlace}>Donaciones</NavLink>}
          {usuario?.rol === 'aliado' && <NavLink to="/aliado" className={enlace}>Mi cafetería</NavLink>}
          {usuario?.rol === 'admin' && <NavLink to="/admin" className={enlace}>Panel</NavLink>}
          {usuario && <button onClick={salir} className="inline-flex min-h-12 items-center rounded-lg px-2 text-sm font-medium hover:bg-univalle-700 sm:px-3">Salir</button>}
        </nav>
      </div>
    </header>
  );
}

const TITULOS: Record<string, string> = {
  '/entrar': 'Entrar', '/registro': 'Crear cuenta', '/privacidad': 'Política de privacidad', '/platos': 'Platos disponibles',
  '/mi-plato': 'Mi plato', '/donaciones': 'Donaciones', '/aliado': 'Mi cafetería', '/admin': 'Panel de Bienestar Universitario',
};

/** En una app de una sola página, al cambiar de pantalla se actualiza el título y el foco pasa al contenido. */
function useAnunciarRuta() {
  const { pathname } = useLocation();
  const primera = useRef(true);
  useEffect(() => {
    const t = TITULOS[pathname];
    document.title = t ? `${t} · Plato Solidario Univalle` : 'Plato Solidario Univalle';
    if (primera.current) { primera.current = false; return; }
    document.getElementById('contenido')?.focus();
  }, [pathname]);
}

export default function App() {
  useAnunciarRuta();
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:font-semibold focus:text-univalle-800">Saltar al contenido</a>
      <Menu />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-6 focus:outline-none">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/entrar" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/privacidad" element={<Privacidad />} />
          <Route path="/platos" element={<Protegida rol="estudiante"><Platos /></Protegida>} />
          <Route path="/mi-plato" element={<Protegida rol="estudiante"><MiPlato /></Protegida>} />
          <Route path="/donaciones" element={<Protegida rol="donante"><Donaciones /></Protegida>} />
          <Route path="/aliado" element={<Protegida rol="aliado"><PanelAliado /></Protegida>} />
          <Route path="/admin" element={<Protegida rol="admin"><PanelAdmin /></Protegida>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
