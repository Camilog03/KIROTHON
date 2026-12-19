#!/usr/bin/env node
// Arranca la demo completa con un solo comando: `npm run demo`.
//   1. Verifica la versión de Node.
//   2. Reinicia la base de datos con datos de demostración (modo --demo: cupos vigentes las próximas horas).
//   3. Levanta el backend ([api]) y el frontend ([web]) juntos. Ctrl+C detiene los dos.
// Solo usa módulos incluidos en Node: no necesita dependencias.

// --- 1. Versión de Node (antes de cargar nada más, para dar un mensaje claro) ---
const [mayor = 0, menor = 0] = process.versions.node.split('.').map(Number);
if (mayor < 22 || (mayor === 22 && menor < 18)) {
  console.error(`\n✖ Necesitas Node.js 22.18 o superior y tienes la versión ${process.versions.node}.`);
  console.error('  Descárgalo en https://nodejs.org/ (la versión LTS sirve) y vuelve a ejecutar: npm run demo\n');
  process.exit(1);
}

const { spawn, spawnSync } = await import('node:child_process');
const { existsSync } = await import('node:fs');
const net = await import('node:net');
const { dirname, join } = await import('node:path');
const { fileURLToPath } = await import('node:url');

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const backend = join(raiz, 'backend');
const frontend = join(raiz, 'frontend');
const PUERTO_API = 3001;
const PUERTO_WEB = 5173;
const URL_WEB = `http://localhost:${PUERTO_WEB}`;

const color = (n, t) => (process.stdout.isTTY ? `\x1b[${n}m${t}\x1b[0m` : t);
const fallar = (mensaje) => { console.error(`\n✖ ${mensaje}\n`); process.exit(1); };

// --- 2. Comprobaciones previas ---
const vite = join(frontend, 'node_modules', 'vite', 'bin', 'vite.js');
if (!existsSync(vite)) fallar('Faltan las dependencias del frontend. Ejecuta primero:  npm run instalar');

const libre = (puerto) =>
  new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.once('listening', () => s.close(() => res(true)));
    s.listen(puerto);
  });
if (!(await libre(PUERTO_API))) fallar(`El puerto ${PUERTO_API} (API) está ocupado. Cierra el programa que lo usa (quizá otra copia de esta demo) e inténtalo de nuevo.`);
if (!(await libre(PUERTO_WEB))) fallar(`El puerto ${PUERTO_WEB} (web) está ocupado. Cierra el programa que lo usa (quizá otra copia de esta demo) e inténtalo de nuevo.`);

// --- 3. Datos de demostración ---
console.log(color(36, '\n▶ Preparando datos de demostración (la base de datos anterior se reemplaza)…'));
const seed = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/seed-cli.ts', '--demo'], { cwd: backend, stdio: 'inherit' });
if (seed.status !== 0) fallar('No se pudieron crear los datos de demostración.');

// --- 4. Backend y frontend juntos ---
let cerrando = false;
const hijos = [];

function matar(hijo) {
  if (!hijo.pid || hijo.exitCode !== null) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-hijo.pid, 'SIGTERM'); // todo el grupo de procesos
  } catch { /* ya terminó */ }
}

function detener(codigo = 0) {
  if (cerrando) return;
  cerrando = true;
  console.log(color(33, '\n■ Deteniendo la demo…'));
  hijos.forEach(matar);
  setTimeout(() => process.exit(codigo), 300);
}

function lanzar(nombre, codigoColor, args, cwd) {
  const prefijo = color(codigoColor, `[${nombre}]`);
  const hijo = spawn(process.execPath, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
  for (const flujo of [hijo.stdout, hijo.stderr]) {
    let resto = '';
    flujo.setEncoding('utf8');
    flujo.on('data', (trozo) => {
      const lineas = (resto + trozo).split(/\r?\n/);
      resto = lineas.pop() ?? '';
      for (const l of lineas) console.log(`${prefijo} ${l}`);
    });
    flujo.on('end', () => { if (resto) console.log(`${prefijo} ${resto}`); });
  }
  hijo.on('exit', (codigo, senal) => {
    if (cerrando) return;
    console.error(`${prefijo} terminó de forma inesperada (${senal ?? `código ${codigo}`}).`);
    detener(codigo || 1);
  });
  hijos.push(hijo);
}

process.on('SIGINT', () => detener(0));
process.on('SIGTERM', () => detener(0));

lanzar('api', 35, ['--disable-warning=ExperimentalWarning', 'src/server.ts'], backend);
lanzar('web', 36, [vite, '--strictPort', '--port', String(PUERTO_WEB)], frontend);

// --- 5. Aviso cuando todo está listo ---
async function responde(url) {
  try { return (await fetch(url)).ok; } catch { return false; }
}
const limite = Date.now() + 30_000;
while (!cerrando && Date.now() < limite) {
  if ((await responde(`http://localhost:${PUERTO_API}/salud`)) && (await responde(URL_WEB))) {
    console.log(color(32, `
══════════════════════════════════════════════════════════
 ✅ Plato Solidario está listo
    Abre:        ${URL_WEB}
    Contraseña:  Univalle2025!  (todos los usuarios de prueba)
    Estudiante:  estudiante1@correounivalle.edu.co
    Aliado:      aliado1@ejemplo.com
    Donante:     donante@ejemplo.com
    Admin:       admin@ejemplo.com
    Ctrl+C para detener la demo
══════════════════════════════════════════════════════════`));
    break;
  }
  await new Promise((r) => setTimeout(r, 400));
}
if (!cerrando && Date.now() >= limite) console.log(color(33, `⚠ Tardó más de lo normal en arrancar. Revisa los mensajes de arriba y abre ${URL_WEB} cuando esté listo.`));
