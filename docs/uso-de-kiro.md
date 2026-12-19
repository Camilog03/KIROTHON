# Cómo usamos Kiro

Bitácora de las funciones de Kiro en Plato Solidario Univalle. Sirve de base para la sección "Cómo usamos Kiro" del README.
Cada entrada indica qué hicimos, para qué sirve, un ejemplo concreto de activación y la evidencia disponible.

## Resumen

| Función | Archivos | Para qué |
|---|---|---|
| Specs | `.kiro/specs/plato-solidario/` | Requisitos EARS, diseño y tareas antes de programar |
| Steering | `.kiro/steering/` (5 archivos) | Que Kiro conozca el producto, el stack y las reglas de privacidad y diseño sin repetirlas |
| Hooks | `.kiro/hooks/` (2 archivos) | Correr pruebas y tipos automáticamente al guardar |
| Skills | `.kiro/skills/` (3 carpetas) | Revisiones repetibles: accesibilidad, lenguaje digno y anonimato |
| MCP | `.kiro/settings/mcp.json` | Consultar la documentación oficial de AWS para el despliegue |

## 1. Specs
- **Qué hicimos:** `requirements.md` en formato EARS (R1 a R12), `design.md` con arquitectura, modelo de datos, API y diagramas, y `tasks.md` con fases y casillas de avance.
- **Para qué:** acordar el alcance antes de escribir código. Las preguntas sobre ambigüedades se resolvieron en la spec.
- **Ejemplo concreto:** al calcular contrastes para R9 se detectaron dos fallos de accesibilidad (foco azul sobre el encabezado rojo, 1.14:1, y bordes de campo de 2.52:1) y se documentaron en `design.md` antes de programar el cambio.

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
- **Evidencia pendiente de completar:** informe real generado por cada skill (se llenará cuando se usen en las tareas M1 a M3).

## 5. MCP
- **Qué hicimos:** `aws-docs` (documentación oficial de AWS) en `.kiro/settings/mcp.json`, con `autoApprove` vacío (Kiro pide permiso en cada uso).
- **Para qué:** consultar documentación actual de Amplify y EC2 al preparar el despliegue (tarea M6), en vez de depender de memoria.
- **Seguridad:** el archivo no contiene claves ni tokens. Si algún día hace falta una, se referencia como `${VARIABLE}`.
- **Requisito:** `uvx` (paquete `uv`) instalado en la máquina donde corre Kiro.
- **Evidencia pendiente de completar:** una consulta real (por ejemplo, sobre variables de entorno en Amplify Hosting) y su resultado.

## Verificación de esta configuración
- Archivos JSON (`mcp.json` y hooks) válidos.
- `grep` de secretos: sin claves en `.kiro/`.
- Código de la aplicación sin modificar (`git status` solo muestra `.kiro/`, `docs/` y, de entregas anteriores, las especificaciones).
