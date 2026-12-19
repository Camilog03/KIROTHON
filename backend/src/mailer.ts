import { run, type Ctx } from './db.ts';

/**
 * Correo local: guarda el mensaje en la tabla `outbox` y lo imprime en consola.
 * Reemplaza a Amazon SES mientras se trabaja en local.
 */
export function enviarCorreo(ctx: Ctx, para: string, asunto: string, cuerpo: string): void {
  run(ctx, 'INSERT INTO outbox (para, asunto, cuerpo, fecha) VALUES (?, ?, ?, ?)', para, asunto, cuerpo, ctx.now().toISOString());
  if (ctx.config.logCorreos) console.log(`\n📧 Para: ${para}\n   Asunto: ${asunto}\n   ${cuerpo.replace(/\n/g, '\n   ')}\n`);
}
