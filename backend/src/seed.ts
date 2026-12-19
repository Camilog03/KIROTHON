import { randomBytes } from 'node:crypto';
import { run, type Ctx } from './db.ts';
import { codigoCorto, hashPassword } from './security.ts';
import { diaLocal } from './time.ts';

export const PASSWORD_DEMO = 'Univalle2025!';
export const CORREO_HISTORIAL = 'historial-demo@correounivalle.edu.co';

const MIN = 60_000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

/** Franjas [hora inicio, min inicio, hora fin, min fin] en hora de Colombia. */
export const FRANJAS = {
  desayuno: [7, 0, 9, 30],
  almuerzo: [12, 0, 14, 30],
  refrigerio: [15, 0, 17, 0],
  excedente: [16, 0, 17, 30],
} as const;
type Franja = readonly [number, number, number, number];

export interface OpcionesSeed {
  /** Deja todos los cupos vigentes desde la hora redondeada actual hasta 4 horas después. */
  demo?: boolean;
  /** Crea 30 días de historial agregado. Por defecto sí. */
  historial?: boolean;
}

const dos = (n: number) => String(n).padStart(2, '0');
/** Instante de una hora local de Colombia (UTC-5) en el día "AAAA-MM-DD". */
const enHora = (dia: string, h: number, m = 0): Date => new Date(`${dia}T${dos(h)}:${dos(m)}:00-05:00`);
const sumarDias = (dia: string, n: number): string => diaLocal(new Date(enHora(dia, 12).getTime() + n * DIA));

/** Generador pseudoaleatorio con semilla: el historial sale igual en cada ejecución. */
function azarConSemilla(semilla: number): () => number {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Horario del cupo de hoy. Si la franja de hoy ya terminó, pasa a mañana en el mismo horario. */
export function ventanaDelSeed(ahora: Date, franja: Franja, demo: boolean): { inicio: Date; fin: Date; dia: string } {
  if (demo) {
    const inicio = new Date(Math.floor(ahora.getTime() / HORA) * HORA); // Colombia usa horas enteras de diferencia con UTC
    return { inicio, fin: new Date(inicio.getTime() + 4 * HORA), dia: diaLocal(inicio) };
  }
  let dia = diaLocal(ahora);
  let fin = enHora(dia, franja[2], franja[3]);
  if (fin <= ahora) {
    dia = sumarDias(dia, 1);
    fin = enHora(dia, franja[2], franja[3]);
  }
  return { inicio: enHora(dia, franja[0], franja[1]), fin, dia };
}

/** Datos de prueba FICTICIOS: 3 cafeterías, un usuario por rol, cupos con horarios realistas y 30 días de historial. */
export function sembrar(ctx: Ctx, opciones: OpcionesSeed = {}) {
  const demo = opciones.demo === true;
  const ahora = ctx.now();
  const iso = ahora.toISOString();
  const hash = hashPassword(PASSWORD_DEMO);

  const usuario = (rol: string, nombre: string | null, correo: string, estado = 'activo', hashPass = hash): string => {
    const id = crypto.randomUUID();
    run(ctx, `INSERT INTO usuarios (id, rol, nombre, correo, pass_hash, estado, fecha_registro, autoriza_datos_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id, rol, nombre, correo, hashPass, estado, iso, iso);
    return id;
  };

  usuario('admin', 'Bienestar Universitario', 'admin@ejemplo.com');
  const donante = usuario('donante', 'Profe Marcela', 'donante@ejemplo.com');
  usuario('estudiante', 'Estudiante Uno', 'estudiante1@correounivalle.edu.co');
  usuario('estudiante', 'Estudiante Dos', 'estudiante2@correounivalle.edu.co');

  // Cafeterías ficticias. Los nombres y lugares son inventados para la demo.
  const cafeterias = [
    { n: 'Sazón del Lago', u: 'Plazoleta central, Meléndez', h: 'L-V 7:00 a.m. - 5:00 p.m.', c: 'aliado1@ejemplo.com', estado: 'aprobado' },
    { n: 'Rincón de Ingeniería', u: 'Edificio 350, primer piso', h: 'L-V 6:30 a.m. - 6:00 p.m.', c: 'aliado2@ejemplo.com', estado: 'aprobado' },
    { n: 'Fogón de Salud', u: 'Facultad de Salud, entrada sur', h: 'L-S 7:00 a.m. - 4:00 p.m.', c: 'aliado3@ejemplo.com', estado: 'pendiente' },
  ];
  const aliadoIds: string[] = [];
  for (const c of cafeterias) {
    const uid = usuario('aliado', c.n, c.c);
    const id = crypto.randomUUID();
    aliadoIds.push(id);
    run(ctx, `INSERT INTO aliados (id, usuario_id, nombre, ubicacion_campus, horario_atencion, estado) VALUES (?, ?, ?, ?, ?, ?)`, id, uid, c.n, c.u, c.h, c.estado);
  }

  // ---- Cupos de hoy (o de mañana si la franja ya pasó) ----
  const cupo = (aliado: number, tipo: string, n: number, desc: string, franja: Franja, origen: string, donacionId: string | null = null) => {
    const v = ventanaDelSeed(ahora, franja, demo);
    run(ctx, `INSERT INTO cupos (id, aliado_id, donacion_id, tipo, descripcion, cantidad_total, cantidad_disponible, inicio, fin, origen, fecha) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      crypto.randomUUID(), aliadoIds[aliado], donacionId, tipo, desc, n, n, v.inicio.toISOString(), v.fin.toISOString(), origen, v.dia);
  };

  const donacionHoy = crypto.randomUUID();
  run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, 'almuerzo', 5, 0, 'confirmada', ?)`, donacionHoy, donante, aliadoIds[0], iso);
  cupo(0, 'desayuno', 4, 'Huevos pericos con arepa y chocolate', FRANJAS.desayuno, 'donacion');
  cupo(0, 'almuerzo', 5, 'Seco de pollo con arroz y ensalada', FRANJAS.almuerzo, 'donacion', donacionHoy);
  cupo(1, 'almuerzo', 6, 'Sudado de carne con arroz, papa y ensalada', FRANJAS.almuerzo, 'donacion');
  cupo(1, 'refrigerio', 8, 'Sándwich y jugo de mora', FRANJAS.refrigerio, 'excedente');
  cupo(1, 'almuerzo', 10, 'Excedentes del día: sopa y bandeja del día', FRANJAS.excedente, 'excedente');
  // Una donación pendiente para probar el flujo de confirmación del aliado.
  run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, 'almuerzo', 3, 1, 'pendiente', ?)`, crypto.randomUUID(), donante, aliadoIds[1], iso);

  // ---- Historial de 30 días (solo datos agregados, sin estudiantes reales) ----
  if (opciones.historial !== false) sembrarHistorial(ctx, ahora, aliadoIds, donante, usuario);

  run(ctx, `INSERT OR REPLACE INTO meta (clave, valor) VALUES ('datos_demo', '1')`);
  return { password: PASSWORD_DEMO, aliadoIds, demo };
}

interface CupoPasado {
  aliado: string; dia: string; tipo: string; origen: string; franja: Franja;
  entregas: number; vencidas: number; restantes: number;
  /** Minutos del día (hora de Colombia) en que se reservan los platos. */
  creacion: [number, number];
  donacionId?: string | null;
}

function sembrarHistorial(
  ctx: Ctx, ahora: Date, aliadoIds: string[], donante: string,
  usuario: (rol: string, nombre: string | null, correo: string, estado?: string, hashPass?: string) => string,
) {
  const azar = azarConSemilla(2025);
  // Cuenta sintética: no es una persona, está inactiva y su contraseña aleatoria no se guarda en ningún sitio.
  const sintetico = usuario('estudiante', null, CORREO_HISTORIAL, 'inactivo', hashPassword(randomBytes(24).toString('hex')));
  // Donaciones agregadas de "la comunidad": otra cuenta sintética inactiva, para que donado y usado cuadren en las estadísticas.
  const comunidad = usuario('donante', null, 'donaciones-demo@ejemplo.com', 'inactivo', hashPassword(randomBytes(24).toString('hex')));
  const codigos = new Set<string>();
  const codigoUnico = () => { let c = codigoCorto(); while (codigos.has(c)) c = codigoCorto(); codigos.add(c); return c; };

  const insertar = (o: CupoPasado) => {
    const inicio = enHora(o.dia, o.franja[0], o.franja[1]).getTime();
    const fin = enHora(o.dia, o.franja[2], o.franja[3]).getTime();
    const total = o.entregas + o.vencidas + o.restantes;
    let donacionId = o.donacionId ?? null;
    if (!donacionId && o.origen === 'donacion') {
      donacionId = crypto.randomUUID();
      run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, ?, ?, 1, 'confirmada', ?)`,
        donacionId, comunidad, o.aliado, o.tipo, total, enHora(o.dia, 9).toISOString());
    }
    const cupoId = crypto.randomUUID();
    run(ctx, `INSERT INTO cupos (id, aliado_id, donacion_id, tipo, descripcion, cantidad_total, cantidad_disponible, inicio, fin, origen, fecha) VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?)`,
      cupoId, o.aliado, donacionId, o.tipo, total, o.vencidas + o.restantes,
      new Date(inicio).toISOString(), new Date(fin).toISOString(), o.origen, o.dia);
    const medianoche = enHora(o.dia, 0).getTime();
    for (let i = 0; i < o.entregas + o.vencidas; i++) {
      const entregada = i < o.entregas;
      const minuto = o.creacion[0] + ((azar() + azar()) / 2) * (o.creacion[1] - o.creacion[0]);
      const creada = medianoche + minuto * MIN;
      const desde = Math.max(creada, inicio);
      const entregadaEn = desde + azar() * (fin - desde) * 0.9;
      const reservaId = crypto.randomUUID();
      run(ctx, `INSERT INTO reservas (id, cupo_id, estudiante_id, codigo_corto, firma_qr, estado, creada_en, expira_en, entregada_en, aviso_1h)
                VALUES (?, ?, ?, ?, 'historial-demo', ?, ?, ?, ?, 1)`,
        reservaId, cupoId, sintetico, codigoUnico(), entregada ? 'entregada' : 'vencida', new Date(creada).toISOString(),
        new Date(fin).toISOString(), entregada ? new Date(entregadaEn).toISOString() : null);
      if (entregada) {
        run(ctx, 'INSERT INTO entregas (reserva_id, cupo_id, aliado_id, tipo, fecha) VALUES (?, ?, ?, ?, ?)', reservaId, cupoId, o.aliado, o.tipo, new Date(entregadaEn).toISOString());
      }
    }
  };

  const hoy = diaLocal(ahora);
  const esDomingo = (dia: string) => enHora(dia, 12).getUTCDay() === 0;
  const esSabado = (dia: string) => enHora(dia, 12).getUTCDay() === 6;

  // Un cupo por día hábil y cafetería aprobada; la demanda crece de forma gradual.
  for (let d = 30; d >= 1; d--) {
    const dia = sumarDias(hoy, -d);
    if (esDomingo(dia)) continue;
    const tendencia = 0.6 + (0.4 * (30 - d)) / 30;
    const factorDia = esSabado(dia) ? 0.4 : 1;
    const bases = [
      { i: 0, escala: 1, origen: 'donacion', franja: FRANJAS.almuerzo, creacion: [420, 810] as [number, number] },
      { i: 1, escala: 0.7, origen: 'excedente', franja: FRANJAS.excedente, creacion: [840, 990] as [number, number] },
    ];
    for (const b of bases) {
      const entregas = Math.max(1, Math.round((8 + azar() * 8) * tendencia * factorDia * b.escala));
      insertar({ aliado: aliadoIds[b.i]!, dia, tipo: 'almuerzo', origen: b.origen, franja: b.franja, creacion: b.creacion,
        entregas, vencidas: Math.floor(azar() * 3.5), restantes: Math.floor(azar() * 3) });
    }
  }

  // Dos donaciones pasadas, para que el historial del donante muestre progreso real.
  const diaHabilDesde = (d: number) => { let dia = sumarDias(hoy, -d); while (esDomingo(dia)) dia = sumarDias(dia, -1); return dia; };
  const donacionPasada = (cantidad: number, anonimo: number, dia: string, entregas: number, restantes: number) => {
    const id = crypto.randomUUID();
    run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, 'almuerzo', ?, ?, 'confirmada', ?)`,
      id, donante, aliadoIds[0], cantidad, anonimo, enHora(dia, 10).toISOString());
    insertar({ aliado: aliadoIds[0]!, dia, tipo: 'almuerzo', origen: 'donacion', franja: FRANJAS.almuerzo, creacion: [480, 780],
      entregas, vencidas: 0, restantes, donacionId: id });
  };
  donacionPasada(10, 0, diaHabilDesde(8), 10, 0);
  donacionPasada(6, 1, diaHabilDesde(3), 4, 2);
}
