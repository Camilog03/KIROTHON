---
name: verificar-anonimato
description: Revisa cualquier endpoint, consulta SQL o respuesta del backend nuevo o modificado y confirma que no expone datos del estudiante (nombre, correo, id) a aliados, donantes, admin ni al público; si falta, agrega una prueba que lo verifique. Úsala siempre que se toque backend/src.
---
# Verificar anonimato

El donante y la cafetería nunca deben poder saber quién recibió un plato. Esta skill comprueba que un cambio no rompa esa promesa.

## Pasos
1. Lee `.kiro/steering/privacidad-y-anonimato.md`.
2. Identifica qué cambió: `git diff` y `git status` sobre `backend/src/`.
3. Busca usos de datos del estudiante fuera de los módulos permitidos:
   `grep -rn "estudiante_id\|estudianteId" backend/src`
   Solo deben aparecer en `reservas.ts`, `tareas.ts` y el esquema de `db.ts`. Cualquier otro uso es un hallazgo.
4. Para cada endpoint nuevo o modificado en `app.ts` y su servicio, revisa:
   - ¿Qué rol lo llama (aliado, donante, admin, público)?
   - ¿La consulta SQL selecciona columnas de `usuarios` o `reservas.estudiante_id`? Si es un listado, ¿las columnas se eligen una a una (sin `SELECT *` que arrastre datos)?
   - ¿La respuesta contiene nombre, correo, id del estudiante u otro dato que permita deducirlo?
   - ¿Las estadísticas y la validación de QR salen de `entregas` y no de `reservas`?
   - ¿Un endpoint público devuelve solo números agregados?
   - ¿Exige JWT y valida rol?
5. Si el cambio es seguro pero **no hay una prueba** que lo respalde, agrégala en `backend/test/` siguiendo el estilo de `api.test.ts`: crea un estudiante con un correo reconocible, haz el flujo y comprueba con `assert.doesNotMatch(JSON.stringify(respuesta), /correo-del-estudiante|id-del-estudiante/)`. Para un endpoint público, comprueba que las claves y los tipos son exactamente los esperados (solo números).
6. Corre `cd backend && npm test` y reporta: archivos revisados, hallazgos (o "ninguno"), pruebas agregadas y resultado.

## Si encuentras una fuga
No la tapes en silencio: describe el problema y propón la corrección. Si el arreglo cambia reglas de negocio (límites, reservas, QR), pide aprobación antes de editar.
