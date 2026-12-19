import { existsSync, rmSync } from 'node:fs';
import { cargarConfig } from './config.ts';
import { abrirDb, type Ctx } from './db.ts';
import { PASSWORD_DEMO, sembrar } from './seed.ts';

const demo = process.argv.includes('--demo');
const config = cargarConfig();
for (const sufijo of ['', '-wal', '-shm']) if (existsSync(config.dbPath + sufijo)) rmSync(config.dbPath + sufijo);
const ctx: Ctx = { db: abrirDb(config.dbPath), config: { ...config, logCorreos: false }, now: () => new Date() };
sembrar(ctx, { demo });
console.log(`✅ Datos de prueba FICTICIOS creados en ${config.dbPath} (la base anterior se reemplazó)`);
console.log(demo
  ? '   Modo demo: todos los cupos quedan vigentes desde la hora actual redondeada hasta 4 horas después.'
  : '   Horarios: desayuno 7:00-9:30, almuerzo 12:00-2:30, refrigerio 3:00-5:00, excedentes 4:00-5:30 (los que ya pasaron quedan para mañana).');
console.log('   Incluye 30 días de historial agregado para las estadísticas.\n');
console.log(`Contraseña de todos: ${PASSWORD_DEMO}`);
console.log(`
Rol          Correo
admin        admin@ejemplo.com
estudiante   estudiante1@correounivalle.edu.co / estudiante2@correounivalle.edu.co
donante      donante@ejemplo.com
aliado       aliado1@ejemplo.com (Sazón del Lago), aliado2@ejemplo.com (Rincón de Ingeniería)
aliado       aliado3@ejemplo.com (Fogón de Salud, pendiente de aprobar)`);
