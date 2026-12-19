import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';

const b64 = (b: Buffer | string): string => Buffer.from(b).toString('base64url');

// ---------- Contraseñas ----------
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verificarPassword(password: string, guardado: string): boolean {
  const [saltHex, hashHex] = guardado.split(':');
  if (!saltHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const hash = scryptSync(password, Buffer.from(saltHex, 'hex'), esperado.length);
  return timingSafeEqual(hash, esperado);
}

// ---------- JWT HS256 (equivalente local al JWT de Cognito) ----------
export interface Claims {
  sub: string;
  rol: string;
  exp: number; // segundos epoch
}

export function firmarJwt(claims: Claims, secreto: string): string {
  const cuerpo = `${b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64(JSON.stringify(claims))}`;
  const firma = createHmac('sha256', secreto).update(cuerpo).digest('base64url');
  return `${cuerpo}.${firma}`;
}

export function verificarJwt(token: string, secreto: string, ahoraMs: number): Claims | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const [h, p, f] = partes as [string, string, string];
  const esperada = createHmac('sha256', secreto).update(`${h}.${p}`).digest();
  const recibida = Buffer.from(f, 'base64url');
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  try {
    const claims = JSON.parse(Buffer.from(p, 'base64url').toString()) as Claims;
    if (typeof claims.exp !== 'number' || claims.exp * 1000 <= ahoraMs) return null;
    return claims;
  } catch {
    return null;
  }
}

// ---------- QR firmado ----------
const PREFIJO_QR = 'PSU1';

export function firmaQr(secreto: string, reservaId: string, cupoId: string, expiraEn: string): string {
  return createHmac('sha256', secreto).update(`${reservaId}|${cupoId}|${expiraEn}`).digest('base64url');
}

export const armarQr = (reservaId: string, firma: string): string => `${PREFIJO_QR}.${reservaId}.${firma}`;

export function leerQr(texto: string): { reservaId: string; firma: string } | null {
  const m = /^PSU1\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/.exec(texto.trim());
  return m ? { reservaId: m[1]!, firma: m[2]! } : null;
}

export function firmasIguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---------- Códigos ----------
// Sin 0/O/1/I/L para evitar confusiones al escribirlo a mano.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function codigoCorto(): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALFABETO[randomInt(ALFABETO.length)];
  return s;
}

export const codigoNumerico = (): string => String(randomInt(100000, 1000000));
