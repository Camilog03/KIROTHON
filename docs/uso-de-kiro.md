# Cómo usamos Kiro

Bitácora de las funciones de Kiro en Plato Solidario Univalle. El README la resume en la sección "Cómo usamos Kiro".

**Regla de honestidad de este documento:** solo se marca como **real** lo que ocurrió de verdad. Lo que está configurado pero no se comprobó se marca como **esperado** o **pendiente de evidencia**. La construcción se hizo en **Kiro Web**, donde algunas funciones (hooks de archivo) no se ejecutan.

## Resumen

| Función | Dónde está | Estado |
|---|---|---|
| Specs | `.kiro/specs/plato-solidario/` y `.kiro/specs/identidad-y-portada/` | Usadas de punta a punta (real) |
| Steering | `.kiro/steering/` (5 archivos) | Creado; activación sin evidencia aún |
| Hooks | `.kiro/hooks/` (2 archivos) | Creados y probados por fuera; corren en el IDE y el CLI, no en Kiro Web |
| Skills | `.kiro/skills/` (3 carpetas) | 2 se siguieron a mano (real); 1 sin usar |
| MCP | `.kiro/settings/mcp.json` (sin servidores) | No se usó |
| Powers | — | **Pendiente: lo completa el equipo** |
| Modos del chat | — | Spec, Default y Supervised (ver sección 7) |

## 1. Specs (desarrollo guiado por especificaciones)
- **Qué hicimos:** dos specs, cada una con `requirements.md` (formato EARS), `design.md` y `tasks.md` con casillas de avance.
  - `plato-solidario`: R1 a R8 (registro, platos, reserva, límites, donaciones, aliado, admin, correos), arquitectura, modelo de datos, API y diagramas.
  - `identidad-y-portada`: R9 a R14 (identidad visual de Univalle, portada, experiencia, datos de demostración, límite de intentos de login y versión de Node).
- **Cómo revisamos cada fase:** primero los requisitos con preguntas sobre las ambigüedades, luego el diseño, luego las tareas. Antes de programar se presentó cada spec y se aprobó (en `identidad-y-portada` incluso con una lista de 8 decisiones de diseño). Al terminar cada bloque de tareas se ejecutaron las pruebas y se marcaron las casillas.
- **Para qué:** acordar el alcance antes de escribir código y poder comprobar al final que el código hace lo que dicen las specs.
- **Ejemplos reales:**
  - Al calcular contrastes para R9 se detectaron dos fallos de accesibilidad *antes* de programar (foco azul sobre el encabezado rojo, 1.14:1, y bordes de campo de 2.52:1). Quedaron documentados en `.kiro/specs/identidad-y-portada/design.md`, sección 2, y se corrigieron.
  - El requisito R3.5 (no reservar dos veces el mismo cupo) se tradujo en la prueba de concurrencia de `backend/test/reservas.test.ts` (20 estudiantes, 1 cupo, 1 ganador).
  - Al cerrar la entrega se compararon las specs con el código y se corrigieron 9 diferencias (por ejemplo, la spec decía que el TTL de DynamoDB liberaba los cupos, y eso no es cierto; ver `plato-solidario/design.md`, sección 7).
- **Decisión de alcance:** el despliegue en AWS quedó fuera de la entrega. La Fase 1 de `plato-solidario/tasks.md` se conserva como trabajo futuro.

## 2. Steering
| Archivo | Inclusión | Qué le enseña a Kiro |
|---|---|---|
| `product.md` | siempre | Problema, roles, principios y lenguaje prohibido |
| `tech.md` | siempre | Stack sin dependencias, comandos, configuración solo por variables de entorno |
| `structure.md` | siempre | Carpetas y responsabilidad de cada módulo |
| `privacidad-y-anonimato.md` | al abrir `backend/src/**/*.ts` | `estudiante_id` solo en `reservas.ts` y `tareas.ts`, respuestas sin datos del estudiante, Ley 1581 |
| `diseno-ui.md` | al abrir `frontend/src/**/*.tsx` | Paleta Univalle, rojo de marca frente a rojo de error, WCAG AA, tono |

- **Para qué:** las reglas críticas viven en el repositorio y no en la memoria de quien programa. Los archivos con `fileMatch` solo cargan contexto cuando es relevante.
- **Real:** la regla de `privacidad-y-anonimato.md` ("`estudiante_id` solo en `reservas.ts` y `tareas.ts`") se comprobó con `grep` al crear el archivo y la vigilan las pruebas de `backend/test/api.test.ts`. `tech.md` afirma Node 22.18 o superior y se comprobó con las pruebas en Node 22.24 y 24.24.
- **Esperado:** al editar `backend/src/donaciones.ts`, Kiro recibe `privacidad-y-anonimato.md` y recuerda que el aliado no puede ver el correo del donante. No hay evidencia de que Kiro Web los cargara en esta sesión.

## 3. Hooks
| Hook | Cuándo corre | Comando |
|---|---|---|
| `pruebas-backend.json` | al guardar `backend/src/*.ts` o `backend/test/*.ts` | `cd backend && npm test` |
| `typecheck-frontend.json` | al guardar `frontend/src/*.ts(x)` | `cd frontend && npm run typecheck` |

- **Para qué:** feedback inmediato al guardar. Son hooks de tipo `command`: corren en local, sin modelo de lenguaje y **sin gastar créditos**.
- **Dónde funcionan:** según la documentación de Kiro, los triggers de archivo (`PostFileSave`) funcionan en **Kiro IDE y CLI V3**, no en Kiro Web. Como la construcción fue en Kiro Web, aquí no se ejecutaron.
- **Real:** los JSON son válidos, los patrones aceptan los archivos esperados y rechazan `package.json`, la base de datos y los archivos del otro paquete, y el comando `npm test` pasa (42 pruebas).
- **Esperado:** al guardar `backend/src/reservas.ts` con un error en el descuento de cupos, el hook corre las pruebas y la de concurrencia falla al instante.
- **Pendiente de evidencia:** capturas E1 a E5.

## 4. Skills
| Skill | Cuándo se usa | Resultado |
|---|---|---|
| `revisar-accesibilidad` | al crear o cambiar una pantalla | Informe con problema, criterio WCAG y cambio propuesto; no edita hasta que se apruebe |
| `lenguaje-digno` | al agregar o cambiar textos o correos | Tabla de textos con alternativas cálidas; busca "pobre", "necesitado" y "caridad" |
| `verificar-anonimato` | al tocar `backend/src` | Revisa que `estudiante_id` no salga de `reservas.ts` y `tareas.ts`; agrega una prueba si falta |

- **Para qué:** convertir revisiones que se repiten en procedimientos que Kiro aplica igual cada vez.
- **Real (seguidas a mano):** `revisar-accesibilidad` y `lenguaje-digno` se aplicaron al cierre de `identidad-y-portada` leyendo cada `SKILL.md` y siguiendo sus pasos. Resultado: 13 hallazgos de accesibilidad corregidos y 13 textos mejorados, con informe en `docs/revision-accesibilidad-y-lenguaje.md` y una prueba nueva (`backend/test/lenguaje.test.ts`).
- **Matiz importante:** en Kiro Web el catálogo de skills aparecía vacío, así que **no se activaron por el mecanismo automático de Kiro**. Que Kiro las descubra por sí mismo sigue sin verificarse.
- **`verificar-anonimato`:** no se invocó. Ejemplo esperado: al crear `GET /impacto`, pediría una prueba de que la respuesta solo contiene dos números (esa prueba existe en `backend/test/api.test.ts`, pero no se escribió por esta skill).
- **Pendiente de evidencia:** capturas E6 a E8.

## 5. MCP
**No se usó MCP en esta entrega.** Se configuró un servidor de documentación de AWS pensando en un despliegue que luego quedó fuera de alcance, y no se pudo invocar en esta sesión. Como no se documenta lo que no se usó, se retiró: `.kiro/settings/mcp.json` queda sin servidores y sin claves. Si algún día se añade uno, las claves van como `${VARIABLE}`.

Lo que sí se hizo para la "Arquitectura futura": verificar sus afirmaciones sobre DynamoDB y Cognito con búsqueda web contra la documentación oficial (no es MCP). Eso corrigió un error del diseño (el TTL no libera cupos a tiempo). Detalle y fuentes en `.kiro/specs/plato-solidario/design.md`, sección 7.

## 6. Powers
**Pendiente: lo completa el equipo.** Indicar qué power se instaló y para qué, o escribir "No usamos powers".

## 7. Modos del chat
- **Spec:** para las funcionalidades (requisitos, diseño y tareas antes del código).
- **Default:** para la configuración (steering, hooks, skills).
- **Supervised:** para revisar cada cambio antes de aceptarlo.

## Evidencia pendiente
Lista exacta de capturas que debe tomar la persona que abra el repositorio en **Kiro IDE**. Cada una convierte en "real" un ejemplo hoy marcado como "esperado".

**Preparación (una vez):**
- Abrir la carpeta del repositorio en Kiro IDE.
- `npm run instalar` (el hook de tipos necesita las dependencias del frontend).
- Comprobar que el IDE muestra los 2 hooks y las 3 skills.
- Después de cada prueba que modifique un archivo, restaurarlo con `git checkout -- <archivo>`.

### Hooks
- [ ] **E1. Hook del backend se ejecuta al guardar** (→ sección 3)
  1. Abrir `backend/src/time.ts`, añadir una línea en blanco al final y guardar.
  2. Capturar la salida del hook "Pruebas del backend al guardar": el comando `cd backend && npm test` y el resultado `42 pass, 0 fail`.
  3. Restaurar: `git checkout -- backend/src/time.ts`.
- [ ] **E2. Hook del backend detecta un fallo** (convierte el ejemplo "esperado" de la sección 3 en real)
  1. En `backend/src/db.ts`, cambiar `max_reservas_activas: 1` por `max_reservas_activas: 2` y guardar.
  2. Capturar la salida con al menos una prueba en rojo (se espera que falle la de límites) y su nombre.
  3. Restaurar: `git checkout -- backend/src/db.ts`.
- [ ] **E3. Hook del frontend se ejecuta al guardar**
  1. Abrir `frontend/src/pages/Platos.tsx`, añadir una línea en blanco al final y guardar.
  2. Capturar la salida del hook "Tipos del frontend al guardar" con `npm run typecheck` sin errores.
  3. Restaurar: `git checkout -- frontend/src/pages/Platos.tsx`.
- [ ] **E4. Hook del frontend detecta un error de tipos**
  1. En `frontend/src/api.ts`, añadir al final `const x: number = 'a';` y guardar.
  2. Capturar la salida con el error de TypeScript (archivo, línea y mensaje).
  3. Restaurar: `git checkout -- frontend/src/api.ts`.
- [ ] **E5. Los hooks NO se disparan con archivos que no corresponden**
  1. Guardar `README.md` (o `backend/package.json`) sin cambios.
  2. Capturar el historial de hooks mostrando que no se ejecutó ninguno.

### Skills
- [ ] **E6. `revisar-accesibilidad`**
  1. Pedir en el chat: "Usa la skill revisar-accesibilidad sobre frontend/src/pages/Login.tsx".
  2. Capturar el informe (tabla con archivo, línea, problema, criterio WCAG y cambio propuesto) y que **pida aprobación antes de editar**. No aprobar ninguna edición.
- [ ] **E7. `lenguaje-digno`**
  1. Pedir: "Usa la skill lenguaje-digno sobre los mensajes de backend/src/auth.ts y frontend/src/pages/Login.tsx".
  2. Capturar la tabla de textos y alternativas. No aprobar ninguna edición.
- [ ] **E8. `verificar-anonimato`**
  1. Pedir: "Usa la skill verificar-anonimato sobre backend/src/admin.ts y backend/src/donaciones.ts".
  2. Capturar el resultado de `grep -rn "estudiante_id\|estudianteId" backend/src` y el reporte final.

### Steering (recomendada)
- [ ] **E9. Steering activo**
  1. Capturar el panel de Steering con los 5 archivos.
  2. Con `backend/src/donaciones.ts` abierto, preguntar "¿qué reglas de anonimato aplican a este archivo?" y capturar que la respuesta cita `privacidad-y-anonimato.md`.

**Cómo registrar la evidencia:** en la sección correspondiente, cambiar "Ejemplo esperado" por "Ejemplo real", pegar la salida o el enlace a la imagen, y anotar la fecha y la versión de Kiro IDE.

## Verificación de la configuración
- Los JSON de `mcp.json` y de los hooks son válidos.
- Búsqueda de secretos: sin claves en `.kiro/` (ver la revisión final en el PR).
- `.kiro/` está versionado: `git check-ignore .kiro` no imprime nada.
