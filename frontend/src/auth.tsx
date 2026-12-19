import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, guardarToken, leerToken } from './api';
import type { Usuario } from './types';

interface AuthCtx {
  usuario: Usuario | null;
  cargando: boolean;
  iniciar: (correo: string, password: string) => Promise<Usuario>;
  salir: () => void;
  refrescar: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(!!leerToken());

  const salir = useCallback(() => { guardarToken(null); setUsuario(null); }, []);
  const refrescar = useCallback(async () => { setUsuario(await api<Usuario>('GET', '/me')); }, []);

  useEffect(() => {
    if (leerToken()) refrescar().catch(salir).finally(() => setCargando(false));
    window.addEventListener('sesion-vencida', salir);
    return () => window.removeEventListener('sesion-vencida', salir);
  }, [refrescar, salir]);

  const iniciar = async (correo: string, password: string) => {
    const r = await api<{ token: string; usuario: Usuario }>('POST', '/auth/login', { correo, password });
    guardarToken(r.token);
    setUsuario(r.usuario);
    return r.usuario;
  };

  return <Ctx.Provider value={{ usuario, cargando, iniciar, salir, refrescar }}>{children}</Ctx.Provider>;
}
