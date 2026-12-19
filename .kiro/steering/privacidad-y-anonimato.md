---
inclusion: fileMatch
fileMatchPattern: "backend/src/**/*.ts"
---
# Privacidad y anonimato (backend)

El anonimato es la promesa central del producto: si un aliado o un donante pudiera ver quién recibió un plato, los estudiantes dejarían de usar la app. Por eso estas reglas no se negocian.

## Reglas
1. **`estudiante_id` solo se usa en `reservas.ts` y `tareas.ts`** (más el esquema en `db.ts`). Sirve únicamente para aplicar límites, cancelar, mostrar "mi reserva" y enviar avisos al propio estudiante. No lo uses en ningún otro módulo.
2. **Ninguna respuesta para aliado, donante o admin puede incluir datos del estudiante**: ni nombre, ni correo, ni id, ni código estudiantil. Tampoco datos que permitan deducirlo (por ejemplo, la hora exacta de una reserva junto a otro dato único).
3. **La validación de QR devuelve solo** `{ valido, motivo, mensaje }`. No agregues campos.
4. **El registro de entregas (`entregas`) guarda el ID de la reserva, nunca el del estudiante.** Las estadísticas se calculan sobre `entregas`, no sobre `reservas.estudiante_id`.
5. **El donante** ve cuántos cupos se entregaron, nunca quién los recibió. **El aliado** ve el nombre del donante solo si no donó de forma anónima, y nunca su correo.
6. **Cualquier endpoint público debe devolver solo números agregados** (por ejemplo `/api/impacto`).
7. No registres correos, contraseñas ni tokens en logs ni en mensajes de error. Los errores de login no revelan si el correo existe.
8. Todo endpoint nuevo exige JWT y valida rol en `app.ts`, salvo registro, verificación, login y salud.

## Ley 1581 de 2012 (protección de datos personales, Colombia)
- Pide autorización expresa para tratar datos al registrarse (`autorizaDatos`) y muestra la política de privacidad.
- Recoge solo lo necesario (correo, rol, nombre opcional) y úsalo solo para lo que se informó.
- Respeta los derechos de conocer, actualizar, rectificar y suprimir datos.
- No compartas datos con terceros ni los uses para otros fines.

## Antes de terminar un cambio en el backend
Si tocaste un endpoint o una consulta SQL, busca `estudiante_id` fuera de los dos módulos permitidos, y agrega o actualiza una prueba que compruebe que la respuesta no contiene datos del estudiante (ejemplos en `backend/test/api.test.ts` y `reservas.test.ts`). La skill `verificar-anonimato` guía esa revisión.
