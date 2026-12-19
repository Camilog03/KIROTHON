import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Alerta, Boton, CLASE_ENLACE, Campo, Icono, Seleccion, Tarjeta, Titulo } from '../ui';

export default function Registro() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  // Solo se preselecciona estudiante o donante; cualquier otro valor se ignora.
  const rolUrl = params.get('rol');
  const [rol, setRol] = useState(rolUrl === 'estudiante' || rolUrl === 'donante' ? rolUrl : 'estudiante');
  const [f, setF] = useState({ nombre: '', correo: '', password: '', cafeteria: '', ubicacion: '', horario: '' });
  const [autoriza, setAutoriza] = useState(false);
  const [error, setError] = useState('');
  const [paso, setPaso] = useState<'datos' | 'codigo'>('datos');
  const [codigo, setCodigo] = useState('');
  const [pista, setPista] = useState('');
  const [enviando, setEnviando] = useState(false);
  const cambiar = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function registrar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const r = await api('POST', '/auth/registro', {
        correo: f.correo, password: f.password, rol, nombre: f.nombre || undefined, autorizaDatos: autoriza,
        aliado: rol === 'aliado' ? { nombre: f.cafeteria, ubicacion: f.ubicacion, horario: f.horario } : undefined,
      });
      setPista(r.codigoDev ?? '');
      setPaso('codigo');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  async function verificar(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('POST', '/auth/verificar', { correo: f.correo, codigo });
      nav('/entrar');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (paso === 'codigo') {
    return (
      <Tarjeta>
        <Titulo>Revisa tu correo</Titulo>
        <p className="mb-4">Te enviamos un código de 6 números a <strong>{f.correo}</strong>.</p>
        {pista && (
          <div role="status" className="mb-4 rounded-xl border-2 border-dashed border-univalle-600 bg-univalle-50 p-3 text-sm">
            <p className="font-bold text-univalle-800"><Icono c="🧪" /> Versión de demostración: los correos no se envían</p>
            <p className="mt-1 text-stone-900">Tu código de verificación es <strong className="font-mono text-lg tracking-widest">{pista}</strong>. Escríbelo aquí abajo para activar tu cuenta.</p>
          </div>
        )}
        <form onSubmit={verificar} className="space-y-4">
          <Campo etiqueta="Código de verificación" inputMode="numeric" autoComplete="one-time-code" required value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          {error && <Alerta>{error}</Alerta>}
          <Boton type="submit" className="w-full">Activar mi cuenta</Boton>
        </form>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta>
      <Titulo>Crear cuenta</Titulo>
      <form onSubmit={registrar} className="space-y-4">
        <Seleccion etiqueta="Soy" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="estudiante">Estudiante de Univalle</option>
          <option value="donante">Quiero donar almuerzos</option>
          <option value="aliado">Cafetería o restaurante aliado</option>
        </Seleccion>
        <Campo etiqueta={rol === 'estudiante' ? 'Nombre (opcional)' : 'Tu nombre'} value={f.nombre} onChange={cambiar('nombre')} required={rol !== 'estudiante'} />
        <Campo etiqueta="Correo" type="email" autoComplete="email" required value={f.correo} onChange={cambiar('correo')}
          ayuda={rol === 'estudiante' ? 'Usa tu correo institucional (@correounivalle.edu.co).' : undefined} />
        <Campo etiqueta="Contraseña" type="password" autoComplete="new-password" minLength={8} required value={f.password} onChange={cambiar('password')} ayuda="Mínimo 8 caracteres." />
        {rol === 'aliado' && (<>
          <Campo etiqueta="Nombre de la cafetería" required value={f.cafeteria} onChange={cambiar('cafeteria')} />
          <Campo etiqueta="Ubicación en el campus" required value={f.ubicacion} onChange={cambiar('ubicacion')} />
          <Campo etiqueta="Horario de atención" required value={f.horario} onChange={cambiar('horario')} />
          <Alerta tipo="info">Tu cuenta quedará pendiente hasta que Bienestar Universitario la apruebe.</Alerta>
        </>)}
        <label className="flex min-h-12 items-start gap-3 py-2 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5" checked={autoriza} onChange={(e) => setAutoriza(e.target.checked)} required />
          <span>Autorizo el tratamiento de mis datos personales según la <Link to="/privacidad" className="font-semibold text-univalle-700 underline">política de privacidad</Link> (Ley 1581 de 2012).</span>
        </label>
        {error && <Alerta>{error}</Alerta>}
        <Boton type="submit" disabled={enviando} className="w-full">{enviando ? 'Creando…' : 'Crear cuenta'}</Boton>
      </form>
      <p className="mt-4 text-center text-sm">¿Ya tienes cuenta? <Link className={CLASE_ENLACE} to="/entrar">Entrar</Link></p>
    </Tarjeta>
  );
}
