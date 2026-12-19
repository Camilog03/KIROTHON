# Requisitos: Plato Solidario Univalle

Formato EARS. Alcance MVP: R1 a R7 (estadísticas básicas) y notificaciones por correo.
Zona horaria de referencia: `America/Bogota` (UTC-5). "Sistema" = backend + frontend.

## Glosario
- **Cupo**: un plato (almuerzo, desayuno, refrigerio o mercado) publicado por un aliado.
- **Reserva**: cupo apartado por un estudiante, con QR y código corto.
- **Aliado**: cafetería o restaurante del campus.

## R1. Registro e inicio de sesión
**Historia:** Como estudiante, quiero entrar con mi correo institucional para que la app sepa que soy de Univalle sin pedirme documentos.

1. CUANDO un usuario se registre como estudiante, EL SISTEMA DEBE aceptar únicamente correos que terminen en `@correounivalle.edu.co`.
2. CUANDO el correo de un estudiante no sea institucional, EL SISTEMA DEBE mostrar un mensaje que explique el motivo.
3. EL SISTEMA DEBE verificar el correo con un código enviado por email antes de activar la cuenta.
4. MIENTRAS una cuenta no esté verificada, EL SISTEMA DEBE impedir el inicio de sesión.
5. EL SISTEMA DEBE permitir que los donantes se registren con cualquier correo.
6. CUANDO un aliado se registre, EL SISTEMA DEBE crear su cuenta en estado "pendiente" hasta que un administrador la apruebe.
7. MIENTRAS un aliado esté "pendiente" o "rechazado", EL SISTEMA DEBE impedirle publicar cupos, confirmar donaciones y validar entregas.
8. EL SISTEMA DEBE pedir autorización para el tratamiento de datos personales al registrarse y mostrar la política de privacidad.

## R2. Ver platos disponibles (estudiante)
**Historia:** Como estudiante, quiero ver qué comida hay disponible hoy y dónde, para decidir cuál reclamar.

1. EL SISTEMA DEBE mostrar los platos disponibles con tipo, cafetería, ubicación en el campus, horario de recogida y cupos restantes.
2. EL SISTEMA DEBE permitir filtrar por tipo de comida y por cafetería.
3. EL SISTEMA DEBE mostrar solo cupos con horario vigente, con cantidad disponible mayor que cero y de aliados aprobados.
4. CUANDO no haya platos disponibles, EL SISTEMA DEBE mostrar un mensaje amable y la opción de activar un aviso por correo para nuevos cupos.

## R3. Reclamar un plato (estudiante)
**Historia:** Como estudiante, quiero reclamar un plato y recibir un código para recogerlo sin explicarle a nadie mi situación.

1. CUANDO el estudiante toque "Reclamar mi plato", EL SISTEMA DEBE reservar el cupo y generar un QR firmado y un código alfanumérico de 6 caracteres como respaldo.
2. EL SISTEMA DEBE hacer que el QR expire al terminar el horario de recogida definido por el aliado.
3. CUANDO una reserva expire sin usarse, EL SISTEMA DEBE marcarla como vencida y liberar el cupo.
4. EL SISTEMA DEBE permitir que el estudiante cancele su reserva activa y liberar el cupo.
5. EL SISTEMA DEBE impedir que dos estudiantes reserven el mismo cupo al mismo tiempo, mediante una escritura condicional atómica sobre `cantidadDisponible`.
6. EL SISTEMA DEBE permitir reclamar un plato en 3 toques o menos desde que se abre la app (entrar → Reclamar → ver QR).

## R4. Límites justos de uso
1. EL SISTEMA DEBE permitir como máximo 1 plato por tipo por estudiante por día (hora de Colombia). El valor es configurable por el administrador.
2. EL SISTEMA DEBE permitir como máximo 1 reserva activa a la vez por estudiante (configurable).
3. CUANDO un estudiante acumule 3 reservas vencidas sin recoger en un mes (valor configurable), EL SISTEMA DEBE enviarle un recordatorio amable, una sola vez por mes.
4. EL SISTEMA NO DEBE bloquear automáticamente a ningún estudiante.

## R5. Registrar donaciones (donante)
**Historia:** Como donante, quiero dejar pagados almuerzos en una cafetería para que los usen estudiantes que lo necesiten.

1. EL SISTEMA DEBE permitir al donante elegir una cafetería aliada e indicar cuántos cupos pagó y de qué tipo.
2. CUANDO el donante registre una donación, EL SISTEMA DEBE dejarla en estado "pendiente de confirmación".
3. CUANDO el aliado confirme la donación, EL SISTEMA DEBE crear los cupos con el horario que el aliado defina y mostrarlos a los estudiantes.
4. EL SISTEMA DEBE mostrar al donante su historial y cuántos cupos de cada donación fueron entregados, sin revelar quién los recibió.
5. CUANDO el donante elija donar de forma anónima, EL SISTEMA NO DEBE mostrar su nombre al aliado.
6. EL SISTEMA NO DEBE procesar pagos. El donante paga directamente en la cafetería.
7. CUANDO los cupos de una donación venzan sin usarse, EL SISTEMA DEBE permitir que el aliado los reabra con un nuevo horario.

## R6. Gestión del aliado
**Historia:** Como cafetería, quiero publicar cupos y excedentes, y validar entregas rápidamente en la fila.

1. EL SISTEMA DEBE permitir al aliado aprobado publicar cupos con tipo, cantidad, descripción opcional y horario de recogida.
2. EL SISTEMA DEBE permitir al aliado publicar "excedentes del día" con un horario corto de recogida.
3. EL SISTEMA DEBE permitir al aliado confirmar donaciones pendientes.
4. EL SISTEMA DEBE permitir validar escaneando el QR con la cámara del celular o escribiendo el código de 6 caracteres.
5. CUANDO el código sea válido, EL SISTEMA DEBE mostrar únicamente "✅ Válido: 1 almuerzo" (según el tipo), marcar la reserva como entregada y registrar la entrega.
6. EL SISTEMA NO DEBE mostrar datos personales del estudiante al validar.
7. CUANDO el código esté vencido, ya usado, cancelado, pertenezca a otra cafetería o no exista, EL SISTEMA DEBE mostrar el motivo.
8. CUANDO un QR haya sido alterado, EL SISTEMA DEBE rechazarlo como inexistente.

## R7. Panel del administrador
1. EL SISTEMA DEBE permitir al administrador aprobar o rechazar aliados.
2. EL SISTEMA DEBE permitir al administrador configurar los límites de R4.
3. EL SISTEMA DEBE mostrar estadísticas agregadas y anónimas: platos entregados por día, semana y mes; cupos donados contra usados; cupos vencidos sin usar; horarios de mayor demanda; cafeterías más activas.
4. EL SISTEMA NO DEBE permitir ver qué estudiante reclamó qué plato.
5. EL SISTEMA DEBE permitir exportar las estadísticas a CSV.

## R8. Notificaciones por correo (push fuera del MVP)
1. CUANDO haya nuevos cupos, EL SISTEMA DEBE avisar solo a estudiantes que activaron el aviso.
2. CUANDO falte 1 hora para que venza una reserva, EL SISTEMA DEBE avisar al estudiante una sola vez.
3. CUANDO el aliado confirme una donación, EL SISTEMA DEBE avisar al donante.
4. CUANDO se entregue un cupo de una donación, EL SISTEMA DEBE avisar al donante de forma agregada ("N de M entregados").

## Requisitos no funcionales
- **NF1 Privacidad:** cumplir la Ley 1581 de 2012; mostrar política y pedir autorización.
- **NF2 Anonimato técnico:** el registro de entregas que ve el aliado guarda solo el ID de la reserva. La relación estudiante-reserva solo la usa el backend para aplicar límites.
- **NF3 Seguridad:** todos los endpoints requieren JWT y validan el rol, salvo: registro, verificación, reenvío de código, login, `GET /salud`, `GET /impacto` (solo dos números agregados) y `GET /dev/correos` (solo existe fuera de producción). Los QR se firman con HMAC-SHA256. Las contraseñas se guardan con scrypt.
- **NF4 Rendimiento:** la lista de platos debe cargar en menos de 2 s con 4G. (No medido todavía: pendiente de verificación manual.)
- **NF5 Accesibilidad:** WCAG 2.1 AA (contraste, etiquetas, navegación con lector de pantalla).
- **NF6 Idioma y tono:** español colombiano, cercano y respetuoso. Nunca usar "pobre", "necesitado" ni "caridad".
- **NF7 Móvil primero:** responsive e instalable como PWA.
- **NF8 Costo (requisito del despliegue futuro, fuera de esta entrega):** la arquitectura de AWS debe funcionar dentro de la capa gratuita para el volumen de un piloto universitario.
- **NF9 Ejecución local (requisito vigente de esta entrega):** el sistema completo DEBE poder ejecutarse en una máquina local, sin servicios de AWS ni de pago, con Node.js 22.18 o superior, usando `npm run instalar` y `npm run demo`.

## Decisiones tomadas ante ambigüedades
Se adoptaron estas decisiones: límite diario por tipo; vencidas contadas por mes calendario; horarios en `America/Bogota`; el aliado define el horario al confirmar una donación; los cupos de donación no usados pueden reabrirse y los excedentes no; el aliado ve el nombre del donante solo si no donó de forma anónima.
