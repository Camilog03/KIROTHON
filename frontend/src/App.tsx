import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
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
  const enlace = ({ isActive }: { isActive: boolean }) => `rounded-lg px-3 py-2 font-medium ${isActive ? 'bg-univalle-900' : 'hover:bg-univalle-700'}`;
  return (
    <header className="sobre-rojo bg-univalle-600 text-white">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold">🍽️ Plato Solidario</Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-1 text-sm">
          {usuario?.rol === 'estudiante' && (<>
            <NavLink to="/platos" className={enlace}>Platos</NavLink>
            <NavLink to="/mi-plato" className={enlace}>Mi plato</NavLink>
          </>)}
          {usuario?.rol === 'donante' && <NavLink to="/donaciones" className={enlace}>Mis donaciones</NavLink>}
          {usuario?.rol === 'aliado' && <NavLink to="/aliado" className={enlace}>Mi cafetería</NavLink>}
          {usuario?.rol === 'admin' && <NavLink to="/admin" className={enlace}>Panel</NavLink>}
          {usuario && <button onClick={salir} className="rounded-lg px-3 py-2 font-medium hover:bg-univalle-700">Salir</button>}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-2">Saltar al contenido</a>
      <Menu />
      <main id="contenido" className="mx-auto max-w-3xl px-4 py-6">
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
