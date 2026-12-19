import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import * as admin from './admin.ts';
import * as auth from './auth.ts';
import * as cupos from './cupos.ts';
import { all, get, type Ctx, type Row } from './db.ts';
import * as donaciones from './donaciones.ts';
import { HttpError } from './errors.ts';
import * as reservas from './reservas.ts';
import { verificarJwt } from './security.ts';
import { obj, type Rol } from './validators.ts';

interface Req {
  ctx: Ctx;
  user: Row | null;
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
}
class Respuesta {
  status: number;
  contentType: string;
  body: string;
  headers: Record<string, string>;
  constructor(status: number, contentType: string, body: string, headers: Record<string, string> = {}) {
    this.status = status;
    this.contentType = contentType;
    this.body = body;
    this.headers = headers;
  }
}
type Handler = (r: Req) => unknown;
interface Ruta { metodo: string; patron: RegExp; claves: string[]; roles: Rol[] | 'publico' | 'autenticado'; handler: Handler }

const rutas: Ruta[] = [];
function ruta(metodo: string, path: string, roles: Ruta['roles'], handler: Handler) {
  const claves: string[] = [];
  const patron = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => (claves.push(k), '([^/]+)')) + '$');
  rutas.push({ metodo, patron, claves, roles, handler });
}
const creado = (b: unknown) => new Respuesta(201, 'application/json', JSON.stringify(b));
const uid = (r: Req) => r.user!.id as string;

// ---- Públicas ----
ruta('GET', '/salud', 'publico', () => ({ ok: true }));
ruta('GET', '/impacto', 'publico', (r) =>
  new Respuesta(200, 'application/json', JSON.stringify(admin.impacto(r.ctx)), { 'Cache-Control': 'public, max-age=60' }));
ruta('POST', '/auth/registro', 'publico', (r) => creado(auth.registrar(r.ctx, r.body)));
ruta('POST', '/auth/verificar', 'publico', (r) => auth.verificar(r.ctx, r.body));
ruta('POST', '/auth/reenviar', 'publico', (r) => auth.reenviarCodigo(r.ctx, r.body));
ruta('POST', '/auth/login', 'publico', (r) => auth.login(r.ctx, r.body));

// ---- Cualquier usuario ----
ruta('GET', '/me', 'autenticado', (r) => auth.perfil(r.ctx, r.user!));
ruta('GET', '/aliados', 'autenticado', (r) => auth.listarAliadosAprobados(r.ctx));

// ---- Estudiante ----
ruta('GET', '/cupos', ['estudiante'], (r) => cupos.listarDisponibles(r.ctx, { tipo: r.query.get('tipo'), aliadoId: r.query.get('aliadoId') }));
ruta('POST', '/cupos/:id/reservas', ['estudiante'], (r) => creado(reservas.reclamar(r.ctx, uid(r), r.params.id!)));
ruta('GET', '/reservas/mia', ['estudiante'], (r) => reservas.miReserva(r.ctx, uid(r)));
ruta('DELETE', '/reservas/:id', ['estudiante'], (r) => reservas.cancelar(r.ctx, uid(r), r.params.id!));
ruta('PUT', '/me/notificaciones', ['estudiante'], (r) => auth.configurarNotificaciones(r.ctx, uid(r), r.body));

// ---- Donante ----
ruta('POST', '/donaciones', ['donante'], (r) => creado(donaciones.crear(r.ctx, uid(r), r.body)));
ruta('GET', '/donaciones/mias', ['donante'], (r) => donaciones.mias(r.ctx, uid(r)));

// ---- Aliado ----
ruta('GET', '/aliado/cupos', ['aliado'], (r) => cupos.misCupos(r.ctx, uid(r)));
ruta('POST', '/aliado/cupos', ['aliado'], (r) => creado(cupos.publicar(r.ctx, uid(r), r.body)));
ruta('POST', '/aliado/cupos/:id/reabrir', ['aliado'], (r) => cupos.reabrir(r.ctx, uid(r), r.params.id!, r.body));
ruta('GET', '/aliado/donaciones/pendientes', ['aliado'], (r) => donaciones.pendientesDelAliado(r.ctx, uid(r)));
ruta('POST', '/aliado/donaciones/:id/confirmar', ['aliado'], (r) => donaciones.confirmar(r.ctx, uid(r), r.params.id!, r.body));
ruta('POST', '/aliado/validar', ['aliado'], (r) => {
  const a = auth.aliadoAprobado(r.ctx, uid(r));
  return reservas.validar(r.ctx, a.id, obj(r.body).codigo);
});
ruta('GET', '/aliado/entregas/hoy', ['aliado'], (r) => {
  const a = auth.aliadoAprobado(r.ctx, uid(r));
  const desde = new Date(r.ctx.now().getTime() - 24 * 3600 * 1000).toISOString();
  return { entregadas: get(r.ctx, 'SELECT COUNT(*) AS n FROM entregas WHERE aliado_id = ? AND fecha > ?', a.id, desde)!.n };
});

// ---- Administrador ----
ruta('GET', '/admin/aliados', ['admin'], (r) => admin.listarAliados(r.ctx, r.query.get('estado')));
ruta('POST', '/admin/aliados/:id/aprobar', ['admin'], (r) => admin.decidirAliado(r.ctx, r.params.id!, 'aprobado'));
ruta('POST', '/admin/aliados/:id/rechazar', ['admin'], (r) => admin.decidirAliado(r.ctx, r.params.id!, 'rechazado'));
ruta('GET', '/admin/limites', ['admin'], (r) => admin.verLimites(r.ctx));
ruta('PUT', '/admin/limites', ['admin'], (r) => admin.guardarLimites(r.ctx, r.body));
ruta('GET', '/admin/estadisticas', ['admin'], (r) => admin.estadisticas(r.ctx));
ruta('GET', '/admin/estadisticas.csv', ['admin'], (r) =>
  new Respuesta(200, 'text/csv; charset=utf-8', admin.estadisticasCsv(r.ctx), { 'Content-Disposition': 'attachment; filename="estadisticas.csv"' }));

// ---- Solo desarrollo: ver correos enviados (reemplaza a SES) ----
ruta('GET', '/dev/correos', 'publico', (r) => {
  if (!r.ctx.config.devMode) throw new HttpError(404, 'no_encontrado', 'No existe.');
  return all(r.ctx, 'SELECT * FROM outbox ORDER BY id DESC LIMIT 50');
});

async function leerCuerpo(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const p of req) {
    total += (p as Buffer).length;
    if (total > 100_000) throw new HttpError(413, 'cuerpo_grande', 'La solicitud es demasiado grande.');
    partes.push(p as Buffer);
  }
  if (!partes.length) return undefined;
  try {
    return JSON.parse(Buffer.concat(partes).toString());
  } catch {
    throw new HttpError(400, 'json_invalido', 'No pudimos leer los datos enviados.');
  }
}

function autenticar(ctx: Ctx, req: IncomingMessage): Row | null {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  const claims = verificarJwt(h.slice(7), ctx.config.jwtSecret, ctx.now().getTime());
  if (!claims) return null;
  const u = get(ctx, `SELECT * FROM usuarios WHERE id = ? AND estado = 'activo'`, claims.sub);
  return u && u.rol === claims.rol ? u : null;
}

export function crearApp(ctx: Ctx): Server {
  return createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const enviar = (r: Respuesta) => {
      res.writeHead(r.status, {
        'Content-Type': r.contentType,
        'Access-Control-Allow-Origin': ctx.config.corsOrigin,
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'X-Content-Type-Options': 'nosniff',
        ...r.headers,
      });
      res.end(r.body);
    };
    const error = (status: number, codigo: string, mensaje: string) =>
      enviar(new Respuesta(status, 'application/json', JSON.stringify({ error: { codigo, mensaje } })));
    try {
      if (req.method === 'OPTIONS') return enviar(new Respuesta(204, 'text/plain', ''));
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname.replace(/^\/api(?=\/)/, '');
      let encontrada: { ruta: Ruta; params: Record<string, string> } | null = null;
      let existePath = false;
      for (const r of rutas) {
        const m = r.patron.exec(path);
        if (!m) continue;
        existePath = true;
        if (r.metodo !== req.method) continue;
        encontrada = { ruta: r, params: Object.fromEntries(r.claves.map((k, i) => [k, decodeURIComponent(m[i + 1]!)])) };
        break;
      }
      if (!encontrada) return existePath ? error(405, 'metodo_no_permitido', 'Método no permitido.') : error(404, 'no_encontrado', 'No existe esa ruta.');

      const { ruta: r, params } = encontrada;
      let user: Row | null = null;
      if (r.roles !== 'publico') {
        user = autenticar(ctx, req);
        if (!user) return error(401, 'no_autenticado', 'Inicia sesión para continuar.');
        if (r.roles !== 'autenticado' && !r.roles.includes(user.rol as Rol)) return error(403, 'sin_permiso', 'No tienes permiso para esto.');
      }
      const body = req.method === 'POST' || req.method === 'PUT' ? await leerCuerpo(req) : undefined;
      const out = r.handler({ ctx, user, params, query: url.searchParams, body });
      enviar(out instanceof Respuesta ? out : new Respuesta(200, 'application/json', JSON.stringify(out)));
    } catch (e) {
      if (e instanceof HttpError) return error(e.status, e.codigo, e.message);
      console.error(e);
      error(500, 'error_interno', 'Algo salió mal de nuestro lado. Inténtalo de nuevo.');
    }
  });
}
