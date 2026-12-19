import { crearApp } from './app.ts';
import { cargarConfig } from './config.ts';
import { abrirDb, type Ctx } from './db.ts';
import { procesarTareas } from './tareas.ts';

const config = cargarConfig();
const ctx: Ctx = { db: abrirDb(config.dbPath), config, now: () => new Date() };

setInterval(() => {
  try {
    const r = procesarTareas(ctx);
    if (r.vencidas || r.avisos || r.recordatorios) console.log('⏱  Tareas:', r);
  } catch (e) {
    console.error('Error en tareas periódicas', e);
  }
}, 60_000).unref();

crearApp(ctx).listen(config.port, () => {
  console.log(`🍽️  Plato Solidario API en http://localhost:${config.port}`);
  console.log(`   Base de datos: ${config.dbPath}`);
  console.log('   Correos simulados: se imprimen aquí y en GET /dev/correos');
});
