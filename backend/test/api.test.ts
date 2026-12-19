import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { crearApp } from '../src/app.ts';
import { sembrar, PASSWORD_DEMO } from '../src/seed.ts';
import { nuevoCtx } from './helpers.ts';

const ctx = nuevoCtx();
let server: Server;
let base = '';

before(async () => {
  sembrar(ctx, { historial: false }); // sin historial: las cifras de estas pruebas son exactas
  server = crearApp(ctx);
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
after(() => { server.close(); });

async function api(metodo: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(base + path, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const ct = res.headers.get('content-type') ?? '';
  return { status: res.status, data: ct.includes('json') ? await res.json() : await res.text() } as { status: number; data: any };
}
const login = async (correo: string) => (await api('POST', '/auth/login', undefined, { correo, password: PASSWORD_DEMO })).data.token as string;

test('exige autenticación y respeta roles', async () => {
  assert.equal((await api('GET', '/cupos')).status, 401);
  assert.equal((await api('GET', '/cupos', 'token-falso')).status, 401);
  const est = await login('estudiante1@correounivalle.edu.co');
  assert.equal((await api('GET', '/admin/estadisticas', est)).status, 403);
  assert.equal((await api('POST', '/aliado/validar', est, { codigo: 'ABCDEF' })).status, 403);
  assert.equal((await api('POST', '/donaciones', est, {})).status, 403);
});

test('registro de estudiante → verificación → login', async () => {
  const mal = await api('POST', '/auth/registro', undefined, { correo: 'x@gmail.com', password: 'Password123', rol: 'estudiante', autorizaDatos: true });
  assert.equal(mal.status, 400);
  assert.equal(mal.data.error.codigo, 'correo_no_institucional');

  const ok = await api('POST', '/auth/registro', undefined, { correo: 'nuevo@correounivalle.edu.co', password: 'Password123', rol: 'estudiante', autorizaDatos: true });
  assert.equal(ok.status, 201);
  const sinVerificar = await api('POST', '/auth/login', undefined, { correo: 'nuevo@correounivalle.edu.co', password: 'Password123' });
  assert.equal(sinVerificar.data.error.codigo, 'cuenta_sin_verificar');
  assert.equal((await api('POST', '/auth/verificar', undefined, { correo: 'nuevo@correounivalle.edu.co', codigo: '000000' })).status, 400);
  assert.equal((await api('POST', '/auth/verificar', undefined, { correo: 'nuevo@correounivalle.edu.co', codigo: ok.data.codigoDev })).status, 200);
  assert.equal((await api('POST', '/auth/login', undefined, { correo: 'nuevo@correounivalle.edu.co', password: 'Password123' })).status, 200);
});

test('el aliado nuevo queda pendiente y no puede publicar hasta que el admin lo apruebe', async () => {
  const reg = await api('POST', '/auth/registro', undefined, {
    correo: 'cafe@ejemplo.com', password: 'Password123', rol: 'aliado', autorizaDatos: true, aliado: { nombre: 'Café Nuevo', ubicacion: 'Edificio 100', horario: '7-4' },
  });
  await api('POST', '/auth/verificar', undefined, { correo: 'cafe@ejemplo.com', codigo: reg.data.codigoDev });
  const t = await login('cafe@ejemplo.com').catch(() => '');
  const tok = (await api('POST', '/auth/login', undefined, { correo: 'cafe@ejemplo.com', password: 'Password123' })).data.token;
  const fin = new Date(Date.now() + 3600_000).toISOString();
  const pub = await api('POST', '/aliado/cupos', tok, { tipo: 'almuerzo', cantidad: 3, inicio: new Date().toISOString(), fin });
  assert.equal(pub.data.error.codigo, 'aliado_no_aprobado');

  const admin = await login('admin@ejemplo.com');
  const lista = await api('GET', '/admin/aliados?estado=pendiente', admin);
  const mio = lista.data.find((a: any) => a.nombre === 'Café Nuevo');
  assert.equal((await api('POST', `/admin/aliados/${mio.id}/aprobar`, admin)).status, 200);
  assert.equal((await api('POST', '/aliado/cupos', tok, { tipo: 'almuerzo', cantidad: 3, inicio: new Date().toISOString(), fin })).status, 201);
  void t;
});

test('flujo completo: reclamar → validar → estadísticas anónimas y CSV', async () => {
  const est = await login('estudiante1@correounivalle.edu.co');
  const aliado = await login('aliado1@ejemplo.com');
  const admin = await login('admin@ejemplo.com');

  const lista = await api('GET', '/cupos?tipo=almuerzo', est);
  assert.ok(lista.data.length >= 1);
  assert.ok(lista.data.every((c: any) => c.tipo === 'almuerzo'));
  const cupo = lista.data.find((c: any) => c.aliado.nombre === 'Sazón del Lago');

  const res = await api('POST', `/cupos/${cupo.id}/reservas`, est);
  assert.equal(res.status, 201);
  assert.match(res.data.codigoCorto, /^[A-Z2-9]{6}$/);
  assert.equal((await api('POST', `/cupos/${cupo.id}/reservas`, est)).data.error.codigo, 'reserva_activa');

  const val = await api('POST', '/aliado/validar', aliado, { codigo: res.data.qr });
  assert.equal(val.data.mensaje, '✅ Válido: 1 almuerzo');
  assert.deepEqual(Object.keys(val.data).sort(), ['mensaje', 'motivo', 'valido']);
  assert.equal((await api('POST', '/aliado/validar', aliado, { codigo: res.data.codigoCorto })).data.motivo, 'usado');

  const stats = await api('GET', '/admin/estadisticas', admin);
  assert.equal(stats.data.entregadosHoy, 1);
  assert.equal(stats.data.cuposDonadosUsados, 1);
  assert.equal(stats.data.cafeteriasMasActivas[0].cafeteria, 'Sazón del Lago');
  assert.doesNotMatch(JSON.stringify(stats.data), /estudiante1|estudiante_id/);

  const csv = await api('GET', '/admin/estadisticas.csv', admin);
  assert.equal(csv.status, 200);
  assert.match(csv.data, /entregados_hoy","1"/);
});

test('donante: registra, ve su historial sin identidades; el aliado confirma', async () => {
  const donante = await login('donante@ejemplo.com');
  const aliado = await login('aliado2@ejemplo.com');
  const est = await login('estudiante2@correounivalle.edu.co');

  const historial = await api('GET', '/donaciones/mias', donante);
  const confirmada = historial.data.find((d: any) => d.estado === 'confirmada');
  assert.equal(confirmada.entregados, 1, 'la entrega del test anterior se refleja');
  assert.doesNotMatch(JSON.stringify(historial.data), /estudiante/);

  const pendientes = await api('GET', '/aliado/donaciones/pendientes', aliado);
  assert.equal(pendientes.data.length, 1);
  assert.equal(pendientes.data[0].donante, null, 'donación anónima: el aliado no ve el nombre');
  assert.doesNotMatch(JSON.stringify(pendientes.data), /@/);

  const antes = (await api('GET', '/cupos?tipo=almuerzo', est)).data.length;
  const conf = await api('POST', `/aliado/donaciones/${pendientes.data[0].id}/confirmar`, aliado, {
    inicio: new Date().toISOString(), fin: new Date(Date.now() + 3600_000).toISOString(),
  });
  assert.equal(conf.status, 200);
  assert.equal((await api('GET', '/cupos?tipo=almuerzo', est)).data.length, antes + 1);
  assert.equal((await api('POST', `/aliado/donaciones/${pendientes.data[0].id}/confirmar`, aliado, { inicio: new Date().toISOString(), fin: new Date(Date.now() + 3600_000).toISOString() })).status, 409);
});

test('GET /impacto es público y solo devuelve dos números', async () => {
  const res = await fetch(`${base}/impacto`); // sin token
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control') ?? '', /max-age=60/);
  const data = (await res.json()) as Record<string, unknown>;
  assert.deepEqual(Object.keys(data).sort(), ['cafeteriasAliadas', 'platosEntregadosMes']);
  for (const v of Object.values(data)) assert.ok(typeof v === 'number' && Number.isInteger(v) && v >= 0);
  // también por el prefijo /api que usa el frontend
  assert.deepEqual(await (await fetch(`${base}/api/impacto`)).json(), data);
  // nada que parezca un dato personal
  assert.doesNotMatch(JSON.stringify(data), /@|estudiante|correo|nombre|id/i);
});

test('login por HTTP: el 6.º intento fallido responde 429 con mensaje amable', async () => {
  const intento = () => api('POST', '/auth/login', undefined, { correo: 'bloqueo@ejemplo.com', password: 'mala-clave' });
  for (let i = 0; i < 5; i++) assert.equal((await intento()).status, 401);
  const r = await intento();
  assert.equal(r.status, 429);
  assert.equal(r.data.error.codigo, 'demasiados_intentos');
  assert.match(r.data.error.mensaje, /espera \d+ minutos?/);
});
