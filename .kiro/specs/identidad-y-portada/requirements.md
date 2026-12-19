# Requisitos: Identidad visual, portada y presentación

> **Estado: aprobada.**

Spec complementaria de `.kiro/specs/plato-solidario/` (R1 a R8). Objetivo: que la app se vea como un producto de la Universidad del Valle, que el jurado del Kirothon entienda el problema en segundos y que la demo sea creíble.

Formato EARS. Zona horaria de referencia: `America/Bogota` (UTC-5).

## Reglas generales (aplican a todos los requisitos)
- NO se cambia la lógica de negocio del backend: reservas, límites, QR, anonimato ni seguridad existentes. Las únicas adiciones al backend son `GET /api/impacto` (R10), el cambio del seed (R12) y el límite de intentos de login (R13, que solo agrega una comprobación previa).
- Después de cada bloque de tareas deben pasar `cd backend && npm test` y `cd frontend && npm run build`.
- Tono digno: nunca "pobre", "necesitado" ni "caridad".
- Accesibilidad WCAG 2.1 AA: contraste mínimo 4.5:1 en texto normal y 3:1 en bordes, íconos y foco; objetivos táctiles de 48 px; etiquetas y foco visible.

## Fuera de esta spec
El despliegue en AWS es trabajo futuro: esta entrega corre solo en local. La Fase 1 de `plato-solidario/tasks.md` (CDK, Cognito, DynamoDB) queda como camino a producción.

## R9. Identidad visual de Univalle
**Historia:** Como jurado o usuario, quiero que la app se vea como un producto de la Universidad del Valle.

1. EL SISTEMA DEBE usar una paleta `univalle` (50, 100, 600, 700, 800, 900) definida en `frontend/tailwind.config.js`, con el rojo principal `#C8102E` declarado en una única constante.
2. EL SISTEMA NO DEBE usar clases `emerald-*` en ningún archivo del frontend.
3. EL SISTEMA DEBE usar el rojo de marca en encabezado, botones primarios, pestañas activas y títulos.
4. EL SISTEMA DEBE distinguir el rojo de marca del rojo de error: las alertas de error usan fondo rosado claro, borde izquierdo, ícono ⚠️ y texto oscuro; el botón `peligro` usa contorno sin relleno.
5. EL SISTEMA DEBE usar verde (`green-*`) para éxito y azul (`sky-*`) para información.
6. EL SISTEMA DEBE usar fondo `stone-50` y la tipografía del sistema, con títulos en negrita, sin descargar fuentes.
7. EL SISTEMA DEBE actualizar `theme-color` de `index.html`, `theme_color` del manifiesto e `icon.svg` (plato y corazón blancos sobre `#C8102E`, legible a 48 px).
8. EL SISTEMA DEBE mostrar un foco visible con contraste mínimo de 3:1 sobre cada superficie: azul `#1D4ED8` sobre fondos claros y blanco sobre superficies rojas.
9. EL SISTEMA DEBE usar bordes de campo con contraste mínimo de 3:1.
10. EL SISTEMA DEBE documentar en `design.md` el contraste de cada combinación de color usada.

## R10. Portada pública
**Historia:** Como persona que llega por primera vez, quiero entender qué es la app y qué hacer en menos de 10 segundos.

1. CUANDO un usuario sin sesión abra `/`, EL SISTEMA DEBE mostrar la portada. Con sesión, DEBE llevar al panel de su rol, como hoy.
2. LA portada DEBE mostrar el título "Ningún estudiante de Univalle debería estudiar con hambre." y la frase "Conectamos de forma digna y anónima a estudiantes con almuerzos donados por la comunidad universitaria."
3. LA portada DEBE ofrecer "Necesito un plato" (→ `/registro?rol=estudiante`), "Quiero donar" (→ `/registro?rol=donante`) y el enlace "¿Ya tienes cuenta? Entrar".
4. LA portada DEBE explicar "¿Cómo funciona?" en 3 pasos con ícono y una frase cada uno, en columna en móvil y en fila en escritorio.
5. LA portada DEBE incluir "Tu privacidad es lo primero" con 3 puntos: la cafetería y el donante no ven nombre, correo ni código estudiantil.
6. LA portada DEBE mostrar "X platos entregados este mes" obtenido de `GET /api/impacto`.
7. EL endpoint `GET /api/impacto` DEBE ser público y DEBE devolver únicamente `platosEntregadosMes` y `cafeteriasAliadas`, ambos números enteros no negativos, sin ningún dato personal.
8. SI `GET /api/impacto` falla, ENTONCES la portada DEBE ocultar el contador y seguir funcionando.
9. LA portada DEBE tener el pie "Proyecto estudiantil · Universidad del Valle · Cali" y un enlace a la política de privacidad.
10. EL registro DEBE aceptar `?rol=estudiante` o `?rol=donante` para preseleccionar el rol y DEBE ignorar cualquier otro valor. El rol aliado no se preselecciona por URL.

## R11. Mejoras de experiencia
1. MIENTRAS el estudiante tenga una reserva activa, EL SISTEMA DEBE mostrar bajo el QR el tiempo restante ("Te quedan 1 h 25 min para recogerlo"), actualizado cada minuto.
2. CUANDO queden menos de 30 minutos, EL SISTEMA DEBE resaltar el tiempo restante con color e ícono, no solo con color.
3. EL contador DEBE estar en una región `aria-live="polite"` que se anuncie solo al cruzar 30 y 10 minutos, no cada minuto.
4. EL historial del donante DEBE mostrar por donación una barra de progreso y "Tu donación ya alimentó a N de M estudiantes 💛". CUANDO estén todos entregados, DEBE mostrar un mensaje de agradecimiento.
5. EL encabezado DEBE mostrar el ícono, "Plato Solidario" y "Univalle" en texto pequeño, y DEBE mantenerse ordenado en una sola fila en pantallas de 360 px.
6. TODOS los estados vacíos DEBEN usar tono amable y ofrecer una acción clara.
7. CUANDO el aliado valide un código, EL SISTEMA DEBE mostrar el resultado ("✅ Válido: 1 almuerzo" o "⚠️ No válido" con el motivo) a pantalla casi completa y, a los 3 segundos, cerrarlo y volver al escáner si se estaba usando la cámara.
8. EL resultado DEBE poder cerrarse antes con un toque, y el último resultado DEBE quedar escrito bajo el escáner, para no depender de que la persona alcance a leerlo en 3 segundos.

## R12. Datos de demostración realistas
1. EL seed DEBE crear cupos con horarios en `America/Bogota`: desayuno 7:00 a 9:30 a.m., almuerzo 12:00 a 2:30 p.m., refrigerio 3:00 a 5:00 p.m. y excedentes 4:00 a 5:30 p.m.
2. SI al ejecutar el seed un horario de hoy ya terminó, ENTONCES EL seed DEBE crearlo para mañana en el mismo horario.
3. CUANDO se ejecute `npm run seed -- --demo`, EL seed DEBE dejar todos los cupos vigentes desde la hora redondeada actual hasta 4 horas después (por ejemplo, de 2:00 p.m. a 6:00 p.m.).
4. EL seed DEBE usar cafeterías y ubicaciones verosímiles de la sede Meléndez, y el README DEBE aclarar que son datos ficticios y documentar el modo `--demo`.
5. EL seed DEBE crear 30 días de historial de entregas, cupos y reservas vencidas, solo agregados y asociados a dos cuentas sintéticas inactivas que no pueden iniciar sesión (un estudiante y un donante que agrupa las donaciones de la comunidad).
6. LAS estadísticas del administrador y el contador de la portada DEBEN mostrar cifras con sentido tras ejecutar el seed.
7. MIENTRAS la base contenga datos sembrados, EL panel del administrador DEBE mostrar el aviso "Datos de demostración".

## R13. Límite de intentos de inicio de sesión (amplía R1 de `plato-solidario`)
1. CUANDO un mismo correo acumule 5 inicios de sesión fallidos en 15 minutos, EL SISTEMA DEBE responder 429 con un mensaje amable que indique cuánto esperar.
2. MIENTRAS dure el bloqueo, EL SISTEMA NO DEBE evaluar la contraseña.
3. EL límite DEBE aplicar también a correos que no existen, para no revelar cuáles están registrados.
4. CUANDO un inicio de sesión sea exitoso, EL SISTEMA DEBE reiniciar el conteo de ese correo.

## R14. Versión de Node documentada (amplía NF9 de `plato-solidario`)
1. EL README y el campo `engines` de `backend/package.json` DEBEN indicar `>=22.18`.
2. LA documentación DEBE anotar que el backend se probó con Node 22.24 y 24.24.
