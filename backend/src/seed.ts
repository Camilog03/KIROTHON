import { run, type Ctx } from './db.ts';
import { hashPassword } from './security.ts';
import { diaLocal } from './time.ts';

export const PASSWORD_DEMO = 'Univalle2025!';

/** Datos de prueba: 3 cafeterías ficticias, un usuario de cada rol y cupos de ejemplo. */
export function sembrar(ctx: Ctx) {
  const ahora = ctx.now();
  const iso = ahora.toISOString();
  const hash = hashPassword(PASSWORD_DEMO);
  const usuario = (rol: string, nombre: string, correo: string): string => {
    const id = crypto.randomUUID();
    run(ctx, `INSERT INTO usuarios (id, rol, nombre, correo, pass_hash, estado, fecha_registro, autoriza_datos_en) VALUES (?, ?, ?, ?, ?, 'activo', ?, ?)`,
      id, rol, nombre, correo, hash, iso, iso);
    return id;
  };

  usuario('admin', 'Bienestar Universitario', 'admin@ejemplo.com');
  const donante = usuario('donante', 'Profe Marcela', 'donante@ejemplo.com');
  usuario('estudiante', 'Estudiante Uno', 'estudiante1@correounivalle.edu.co');
  usuario('estudiante', 'Estudiante Dos', 'estudiante2@correounivalle.edu.co');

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

  const hora = (h: number) => new Date(ahora.getTime() + h * 3600 * 1000).toISOString();
  const cupo = (aliado: number, tipo: string, n: number, desc: string, ini: number, fin: number, origen: string, donacionId: string | null = null) =>
    run(ctx, `INSERT INTO cupos (id, aliado_id, donacion_id, tipo, descripcion, cantidad_total, cantidad_disponible, inicio, fin, origen, fecha) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      crypto.randomUUID(), aliadoIds[aliado], donacionId, tipo, desc, n, n, hora(ini), hora(fin), origen, diaLocal(ahora));

  const donacionId = crypto.randomUUID();
  run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, 'almuerzo', 5, 0, 'confirmada', ?)`, donacionId, donante, aliadoIds[0], iso);
  cupo(0, 'almuerzo', 5, 'Seco de pollo con arroz y ensalada', 0, 6, 'donacion', donacionId);
  cupo(1, 'almuerzo', 10, 'Excedentes del día: sopa y bandeja del día', 1, 3, 'excedente');
  cupo(1, 'refrigerio', 8, 'Sándwich y jugo', 0, 8, 'excedente');
  cupo(0, 'desayuno', 4, 'Huevos pericos con arepa y chocolate', 0, 4, 'donacion');
  // Una donación pendiente para probar el flujo de confirmación del aliado.
  run(ctx, `INSERT INTO donaciones (id, donante_id, aliado_id, tipo, cantidad, anonimo, estado, fecha) VALUES (?, ?, ?, 'almuerzo', 3, 1, 'pendiente', ?)`, crypto.randomUUID(), donante, aliadoIds[1], iso);

  return { password: PASSWORD_DEMO, aliadoIds };
}
