import { existsSync, rmSync } from 'node:fs';
import { cargarConfig } from './config.ts';
import { abrirDb, type Ctx } from './db.ts';
import { PASSWORD_DEMO, sembrar } from './seed.ts';

const config = cargarConfig();
for (const sufijo of ['', '-wal', '-shm']) if (existsSync(config.dbPath + sufijo)) rmSync(config.dbPath + sufijo);
const ctx: Ctx = { db: abrirDb(config.dbPath), config: { ...config, logCorreos: false }, now: () => new Date() };
sembrar(ctx);
console.log(`✅ Datos de prueba creados en ${config.dbPath} (la base anterior se reemplazó)\n`);
console.log(`Contraseña de todos: ${PASSWORD_DEMO}`);
console.log(`
Rol          Correo
admin        admin@ejemplo.com
estudiante   estudiante1@correounivalle.edu.co / estudiante2@correounivalle.edu.co
donante      donante@ejemplo.com
aliado       aliado1@ejemplo.com (Sazón del Lago), aliado2@ejemplo.com (Rincón de Ingeniería)
aliado       aliado3@ejemplo.com (Fogón de Salud, pendiente de aprobar)`);
