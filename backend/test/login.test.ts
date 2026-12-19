import { test } from 'node:test';
import assert from 'node:assert/strict';
import { login } from '../src/auth.ts';
import { crearUsuario, nuevoCtx } from './helpers.ts';

const bien = (c: string) => ({ correo: c, password: 'Password123' });
const mal = (c: string) => ({ correo: c, password: 'incorrecta' });
const codigo = (f: () => unknown) => { try { f(); return 'ok'; } catch (e: any) { return e.codigo as string; } };

test('login: 5 fallos permiten el 6.º intento bloqueado, incluso con la contraseña correcta', () => {
  const ctx = nuevoCtx();
  crearUsuario(ctx, 'estudiante', 'ana@correounivalle.edu.co');
  for (let i = 0; i < 5; i++) assert.equal(codigo(() => login(ctx, mal('ana@correounivalle.edu.co'))), 'credenciales_invalidas');
  assert.equal(codigo(() => login(ctx, mal('ana@correounivalle.edu.co'))), 'demasiados_intentos');
  assert.equal(codigo(() => login(ctx, bien('ana@correounivalle.edu.co'))), 'demasiados_intentos', 'no se evalúa la contraseña mientras dura el bloqueo');
  assert.throws(() => login(ctx, bien('ana@correounivalle.edu.co')), (e: any) => e.status === 429 && /15 minutos/.test(e.message));
});

test('login: el bloqueo se libera a los 15 minutos y el mensaje indica cuánto falta', () => {
  const ctx = nuevoCtx();
  crearUsuario(ctx, 'estudiante', 'ana@correounivalle.edu.co');
  for (let i = 0; i < 5; i++) codigo(() => login(ctx, mal('ana@correounivalle.edu.co')));
  ctx.avanzar(10);
  assert.throws(() => login(ctx, bien('ana@correounivalle.edu.co')), (e: any) => e.status === 429 && /5 minutos/.test(e.message));
  ctx.avanzar(4);
  assert.throws(() => login(ctx, bien('ana@correounivalle.edu.co')), (e: any) => /1 minuto\b/.test(e.message));
  ctx.avanzar(1);
  assert.ok(login(ctx, bien('ana@correounivalle.edu.co')).token);
});

test('login: un acceso exitoso reinicia el conteo', () => {
  const ctx = nuevoCtx();
  crearUsuario(ctx, 'estudiante', 'ana@correounivalle.edu.co');
  for (let i = 0; i < 4; i++) codigo(() => login(ctx, mal('ana@correounivalle.edu.co')));
  assert.ok(login(ctx, bien('ana@correounivalle.edu.co')).token);
  for (let i = 0; i < 4; i++) assert.equal(codigo(() => login(ctx, mal('ana@correounivalle.edu.co'))), 'credenciales_invalidas');
  assert.ok(login(ctx, bien('ana@correounivalle.edu.co')).token, 'solo 4 fallos desde el reinicio: no hay bloqueo');
});

test('login: los fallos viejos salen de la ventana de 15 minutos', () => {
  const ctx = nuevoCtx();
  crearUsuario(ctx, 'estudiante', 'ana@correounivalle.edu.co');
  for (let i = 0; i < 4; i++) codigo(() => login(ctx, mal('ana@correounivalle.edu.co')));
  ctx.avanzar(16);
  for (let i = 0; i < 4; i++) assert.equal(codigo(() => login(ctx, mal('ana@correounivalle.edu.co'))), 'credenciales_invalidas');
});

test('login: los correos inexistentes también se limitan y responden igual que los reales', () => {
  const ctx = nuevoCtx();
  crearUsuario(ctx, 'estudiante', 'real@correounivalle.edu.co');
  const secuencia = (c: string) => Array.from({ length: 7 }, () => codigo(() => login(ctx, mal(c))));
  assert.deepEqual(secuencia('fantasma@correounivalle.edu.co'), secuencia('real@correounivalle.edu.co'));
  assert.equal(secuencia('otro-fantasma@ejemplo.com')[5], 'demasiados_intentos');
});

test('login: cada correo tiene su propio conteo y mayúsculas o espacios no lo evaden', () => {
  const ctx = nuevoCtx();
  crearUsuario(ctx, 'estudiante', 'ana@correounivalle.edu.co');
  crearUsuario(ctx, 'estudiante', 'luis@correounivalle.edu.co');
  for (let i = 0; i < 5; i++) codigo(() => login(ctx, mal(i % 2 ? ' ANA@correounivalle.edu.co ' : 'ana@correounivalle.edu.co')));
  assert.equal(codigo(() => login(ctx, bien('Ana@CorreoUnivalle.edu.co'))), 'demasiados_intentos');
  assert.ok(login(ctx, bien('luis@correounivalle.edu.co')).token, 'otra persona no se ve afectada');
});
