export interface Config {
  port: number;
  dbPath: string;
  jwtSecret: string;
  qrSecret: string;
  /** En modo dev, el código de verificación también se devuelve en la respuesta. */
  devMode: boolean;
  logCorreos: boolean;
  corsOrigin: string;
}

export function cargarConfig(env: Record<string, string | undefined> = process.env): Config {
  const produccion = env.NODE_ENV === 'production';
  if (produccion && (!env.JWT_SECRET || !env.QR_SECRET)) {
    throw new Error('En producción debes definir JWT_SECRET y QR_SECRET');
  }
  return {
    port: Number(env.PORT ?? 3001),
    dbPath: env.DB_PATH ?? new URL('../data/plato.db', import.meta.url).pathname,
    jwtSecret: env.JWT_SECRET ?? 'dev-jwt-secret-cambiar',
    qrSecret: env.QR_SECRET ?? 'dev-qr-secret-cambiar',
    devMode: !produccion,
    logCorreos: env.LOG_CORREOS !== 'false',
    corsOrigin: env.CORS_ORIGIN ?? '*',
  };
}
