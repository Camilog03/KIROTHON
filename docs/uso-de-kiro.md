# Cómo usamos Kiro

Bitácora de las funciones de Kiro en Plato Solidario Univalle. Sirve de base para la sección "Cómo usamos Kiro" del README.
Cada entrada indica qué hicimos, para qué sirve, un ejemplo concreto de activación y la evidencia disponible.

## Resumen

| Función | Archivos | Para qué |
|---|---|---|
| Specs | `.kiro/specs/plato-solidario/` y `.kiro/specs/identidad-y-portada/` | Requisitos EARS, diseño y tareas antes de programar |
| Steering | `.kiro/steering/` (5 archivos) | Que Kiro conozca el producto, el stack y las reglas de privacidad y diseño sin repetirlas |
| Hooks | `.kiro/hooks/` (2 archivos) | Correr pruebas y tipos automáticamente al guardar |
| Skills | `.kiro/skills/` (3 carpetas) | Revisiones repetibles: accesibilidad, lenguaje digno y anonimato |
| MCP | `.kiro/settings/mcp.json` | Consultar la documentación oficial de AWS para el despliegue |

## 1. Specs
- **Qué hicimos:** dos specs, cada una con `requirements.md` (EARS), `design.md` y `tasks.md` con casillas de avance.
  - `plato-solidario`: R1 a R8, arquitectura, modelo de datos, API y diagramas. Está implementada en local.
  - `identidad-y-portada`: R9 a R14 (identidad visual, portada, experiencia, datos de demo, límite de login y versión de Node). **Aprobada e implementada** (M1 a M5). Pendientes: `npm run build` del frontend y revisión visual en el navegador.
  - `despliegue-demo-gratis`: todavía no existe. Cubrirá el despliegue en AWS.
- **Para qué:** acordar el alcance antes de escribir código. Las preguntas sobre ambigüedades se resolvieron en la spec.
- **Ejemplo concreto:** al calcular contrastes para R9 se detectaron dos fallos de accesibilidad (foco azul sobre el encabezado rojo, 1.14:1, y bordes de campo de 2.52:1) y se documentaron en `.kiro/specs/identidad-y-portada/design.md` antes de programar el cambio.

## 2. Steering
| Archivo | Inclusión | Qué le enseña a Kiro |
|---|---|---|
| `product.md` | siempre | Problema, roles, principios y lenguaje prohibido |
| `tech.md` | siempre | Stack sin dependencias, comandos, configuración solo por variables de entorno |
| `structure.md` | siempre | Carpetas y responsabilidad de cada módulo |
| `privacidad-y-anonimato.md` | al abrir `backend/src/**/*.ts` | `estudiante_id` solo en `reservas.ts` y `tareas.ts`, respuestas sin datos del estudiante, Ley 1581 |
| `diseno-ui.md` | al abrir `frontend/src/**/*.tsx` | Paleta Univalle, rojo de marca frente a rojo de error, WCAG AA, tono |

- **Para qué:** las reglas críticas viven en el repositorio y no en la memoria de quien programa. Los archivos con `fileMatch` solo cargan contexto cuando es relevante, así se ahorra contexto.
- **Ejemplo esperado de activación:** al editar `backend/src/donaciones.ts`, Kiro recibe `privacidad-y-anonimato.md` y recuerda que el aliado no puede ver el correo del donante. Al editar `frontend/src/pages/Platos.tsx`, recibe `diseno-ui.md`.
- **Verificación hecha:** `tech.md` afirma Node 22.18+ y se comprobó ejecutando las 23 pruebas con Node 22.24 y con 24.24: todas pasan. El límite inferior 22.18 sale de la documentación de Node y no se probó con esa versión exacta.

## 3. Hooks
| Hook | Cuándo corre | Comando |
|---|---|---|
| `pruebas-backend.json` | al guardar `backend/src/*.ts` o `backend/test/*.ts` | `cd backend && npm test` |
| `typecheck-frontend.json` | al guardar `frontend/src/*.ts(x)` | `cd frontend && npm run typecheck` |

- **Para qué:** feedback inmediato. Son hooks de tipo `command`: corren en local, sin LLM y **sin gastar créditos**.
- **Ejemplo esperado:** al guardar `backend/src/reservas.ts` con un error en el descuento de cupos, el hook corre las pruebas y la de concurrencia falla al instante.
- **Importante, dónde funcionan:** según la documentación de Kiro, los triggers de archivo (`PostFileSave`) funcionan en **Kiro IDE y CLI V3**, no en Kiro Web. Esta sesión de construcción fue en Kiro Web, así que ahí los hooks no se ejecutan. Para demostrarlos hay que abrir el repositorio en el IDE o el CLI.
- **Verificación hecha:** los JSON son válidos, los patrones aceptan los archivos esperados y rechazan `package.json`, la base de datos y los archivos del otro paquete, y el comando `cd backend && npm test` pasa. El comando `npm run typecheck` del frontend requiere `npm install` previo y no se pudo ejecutar en el sandbox (sin acceso a npm).
- **Evidencia pendiente de completar:** captura o texto de la salida del hook al guardar un archivo, tomada en el IDE.

## 4. Skills
| Skill | Cuándo se usa | Resultado |
|---|---|---|
| `revisar-accesibilidad` | al crear o cambiar una pantalla | Informe con problema, criterio WCAG y cambio propuesto; no edita hasta que se apruebe |
| `lenguaje-digno` | al agregar o cambiar textos o correos | Tabla de textos con alternativas cálidas; busca "pobre", "necesitado" y "caridad" |
| `verificar-anonimato` | al tocar `backend/src` | Revisa que `estudiante_id` no salga de `reservas.ts` y `tareas.ts`; agrega una prueba si falta |

- **Para qué:** convertir revisiones que se repiten en procedimientos que Kiro aplica igual cada vez.
- **Ejemplo esperado:** al crear `GET /api/impacto` (R10), `verificar-anonimato` pide una prueba que compruebe que la respuesta solo contiene dos números.
- **Evidencia pendiente de completar:** informe real generado por cada skill (se llenará cuando se usen en las tareas M1 a M3 de `identidad-y-portada`).

## 5. MCP
- **Qué hicimos:** `aws-docs` (documentación oficial de AWS) en `.kiro/settings/mcp.json`, con `autoApprove` vacío (Kiro pide permiso en cada uso).
- **Para qué:** consultar documentación actual de Amplify y EC2 al preparar el despliegue (spec `despliegue-demo-gratis`, aún por crear), en vez de depender de memoria.
- **Seguridad:** el archivo no contiene claves ni tokens. Si algún día hace falta una, se referencia como `${VARIABLE}`.
- **Requisito:** `uvx` (paquete `uv`) instalado en la máquina donde corre Kiro.
- **Evidencia pendiente de completar:** una consulta real (por ejemplo, sobre variables de entorno en Amplify Hosting) y su resultado.

## Registro de la funcionalidad `identidad-y-portada` (sesión del Kirothon)
Solo se marca como **real** lo que ocurrió en esta sesión de Kiro Web. Lo demás sigue como "esperado" o "pendiente".

### Flujo Spec (real)
1. **Requisitos:** se redactó `requirements.md` (EARS) con R9 a R14. Se pidieron decisiones sobre las ambigüedades antes de programar.
2. **Diseño:** `design.md` con paleta, tabla de contrastes y decisiones por aprobar. Al calcular contrastes se detectaron dos fallos antes de escribir código (foco azul sobre el encabezado rojo, 1.14:1, y bordes de campo de 2.52:1).
3. **Reubicación:** a pedido del equipo, R9 a R12 se movieron de la spec `plato-solidario` a una spec nueva (`identidad-y-portada`) y el despliegue en AWS quedó para otra (`despliegue-demo-gratis`, todavía no creada).
4. **Aprobación:** el equipo aprobó la spec y sus 8 decisiones de diseño.
5. **Tareas:** `tasks.md` guió la ejecución M1 a M5 en orden de prioridad (M1, M2, M4 y luego M3 y M5), con casillas marcadas al terminar cada bloque, una ejecución de `npm test` por bloque y un commit por bloque.
6. **Resultado medible:** de 23 a 42 pruebas del backend, todas verdes con Node 22.24 y 24.24. Quedan pendientes el `npm run build` del frontend y la revisión visual (no hay acceso a npm ni a un navegador en el sandbox).

### Skills
| Skill | ¿Se usó en esta sesión? | Cómo | Resultado |
|---|---|---|---|
| `revisar-accesibilidad` | **Sí, de forma manual** | Se leyó `SKILL.md` y se siguieron sus pasos sobre 7 páginas y los componentes compartidos | 13 hallazgos y todos corregidos. Informe en `docs/revision-accesibilidad-y-lenguaje.md` |
| `lenguaje-digno` | **Sí, de forma manual** | Igual: se siguió `SKILL.md` sobre textos de pantalla, mensajes de error y los 8 correos | 0 palabras prohibidas y 13 textos mejorados. Prueba nueva que lo vigila |
| `verificar-anonimato` | **No** | No se invocó en esta sesión | Pendiente (ejemplo "esperado" en la sección 4) |

**Matiz importante:** estas dos skills no se activaron por el mecanismo automático de Kiro. En esta sesión de Kiro Web el catálogo de skills aparecía vacío, así que se aplicó el procedimiento escrito en cada `SKILL.md` leyéndolo a mano. Que Kiro las descubra y active por sí mismo sigue sin verificarse y depende de las capturas E6 a E8 de la sección "Evidencia pendiente".

### Lo que NO ocurrió en esta sesión (sigue pendiente de evidencia)
- Hooks de archivo: no corren en Kiro Web (solo en IDE y CLI V3). Capturas E1 a E5.
- MCP `aws-docs`: no se usó. Capturas E9 y E10.
- Steering: los archivos existen en el repositorio, pero no se comprobó que Kiro Web los cargara en esta sesión. Captura E11.

## Evidencia pendiente
Lista exacta de capturas que debe tomar la persona que abra el repositorio en **Kiro IDE**. Cada una convierte en "real" un ejemplo hoy marcado como "esperado". Mientras no exista la evidencia, el ejemplo se queda como "esperado". Marca la casilla y pega el texto (o enlaza la imagen) en la sección indicada.

**Preparación (una vez):**
- Abrir la carpeta del repositorio en Kiro IDE, en la rama `feat/plato-solidario-local`.
- `cd frontend && npm install` (necesario para el hook de tipos).
- Comprobar que el IDE muestra los 2 hooks, las 3 skills y el servidor MCP `aws-docs`.
- Para el MCP, tener `uv` instalado (`uvx --version`).
- Después de cada prueba que modifique un archivo, restaurarlo con `git checkout -- <archivo>`.

### Hooks
- [ ] **E1. Hook del backend se ejecuta al guardar** (→ sección 3, ejemplo del backend)
  1. Abrir `backend/src/time.ts`, añadir una línea en blanco al final y guardar.
  2. Capturar el panel o la salida del hook "Pruebas del backend al guardar" mostrando el comando `cd backend && npm test` y el resultado `23 pass, 0 fail`.
  3. Restaurar: `git checkout -- backend/src/time.ts`.
- [ ] **E2. Hook del backend detecta un fallo** (→ convierte el ejemplo "esperado" de la sección 3 en real)
  1. En `backend/src/db.ts`, cambiar `max_reservas_activas: 1` por `max_reservas_activas: 2` y guardar.
  2. Capturar la salida del hook con al menos una prueba en rojo (se espera que falle la de límites) y el nombre de la prueba.
  3. Restaurar: `git checkout -- backend/src/db.ts`. Capturar, opcionalmente, el hook en verde otra vez.
- [ ] **E3. Hook del frontend se ejecuta al guardar** (→ sección 3)
  1. Abrir `frontend/src/pages/Platos.tsx`, añadir una línea en blanco al final y guardar.
  2. Capturar la salida del hook "Tipos del frontend al guardar" con `npm run typecheck` terminando sin errores.
  3. Restaurar: `git checkout -- frontend/src/pages/Platos.tsx`.
- [ ] **E4. Hook del frontend detecta un error de tipos**
  1. En `frontend/src/api.ts`, añadir al final `const x: number = 'a';` y guardar.
  2. Capturar la salida con el error de TypeScript (archivo, línea y mensaje).
  3. Restaurar: `git checkout -- frontend/src/api.ts`.
- [ ] **E5. Los hooks NO se disparan con archivos que no corresponden**
  1. Guardar `README.md` (o `backend/package.json`) sin cambios.
  2. Capturar el historial de hooks mostrando que no se ejecutó ninguno.

### Skills
- [ ] **E6. `revisar-accesibilidad`** (→ sección 4)
  1. Pedir en el chat: "Usa la skill revisar-accesibilidad sobre frontend/src/pages/Login.tsx".
  2. Capturar el informe (tabla con archivo, línea, problema, criterio WCAG y cambio propuesto) y que la skill **pida aprobación antes de editar**. No aprobar ninguna edición.
- [ ] **E7. `lenguaje-digno`**
  1. Pedir: "Usa la skill lenguaje-digno sobre los mensajes de backend/src/auth.ts y frontend/src/pages/Login.tsx".
  2. Capturar la tabla de textos actuales y alternativas propuestas. No aprobar ninguna edición.
- [ ] **E8. `verificar-anonimato`**
  1. Pedir: "Usa la skill verificar-anonimato sobre backend/src/admin.ts y backend/src/donaciones.ts".
  2. Capturar el resultado de `grep -rn "estudiante_id\|estudianteId" backend/src` y el reporte final (archivos revisados, hallazgos y resultado de `npm test`).

### MCP
- [ ] **E9. Servidor `aws-docs` conectado**
  1. Capturar el panel de MCP del IDE con `aws-docs` en estado conectado.
- [ ] **E10. Consulta real a la documentación de AWS** (→ sección 5)
  1. Pedir: "Usando aws-docs, ¿cómo configuro variables de entorno en AWS Amplify Hosting?".
  2. Capturar el aviso de permiso para usar la herramienta (porque `autoApprove` está vacío) y la respuesta con los enlaces a la documentación.

### Recomendada (steering)
- [ ] **E11. Steering activo**
  1. Capturar el panel de Steering con los 5 archivos.
  2. Con `backend/src/donaciones.ts` abierto, preguntar "¿qué reglas de anonimato aplican a este archivo?" y capturar que la respuesta cita `privacidad-y-anonimato.md`.

**Cómo registrar la evidencia:** en la sección correspondiente, cambiar "Ejemplo esperado" por "Ejemplo real", pegar la salida o el enlace a la imagen, y poner la fecha y la versión de Kiro IDE usada.

## Verificación de esta configuración
- Archivos JSON (`mcp.json` y hooks) válidos.
- `grep` de secretos: sin claves en `.kiro/`.
- Código de la aplicación sin modificar (`git status` solo muestra `.kiro/`, `docs/` y, de entregas anteriores, las especificaciones).
