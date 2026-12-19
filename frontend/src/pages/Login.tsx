import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Alerta, Boton, Campo, Tarjeta, Titulo } from '../ui';

const INICIO = { estudiante: '/platos', donante: '/donaciones', aliado: '/aliado', admin: '/admin' } as const;

export default function Login() {
  const { iniciar } = useAuth();
  const nav = useNavigate();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const u = await iniciar(correo, password);
      nav(INICIO[u.rol]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta>
      <Titulo>Entrar</Titulo>
      <p className="mb-4 text-stone-700">Comida para quien la necesita, de forma digna y anónima.</p>
      <form onSubmit={enviar} className="space-y-4">
        <Campo etiqueta="Correo" type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
        <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Alerta>{error}</Alerta>}
        <Boton type="submit" disabled={enviando} className="w-full">{enviando ? 'Entrando…' : 'Entrar'}</Boton>
      </form>
      <p className="mt-4 text-center text-sm">¿Aún no tienes cuenta? <Link className="font-semibold text-univalle-700 underline" to="/registro">Crear cuenta</Link></p>
    </Tarjeta>
  );
}
