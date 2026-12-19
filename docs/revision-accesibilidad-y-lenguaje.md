# Revisión de accesibilidad y lenguaje (cierre de `identidad-y-portada`)

Informe generado siguiendo los pasos de `.kiro/skills/revisar-accesibilidad/SKILL.md` y `.kiro/skills/lenguaje-digno/SKILL.md`.
Alcance: Portada, MiPlato, Donaciones, PanelAliado, PanelAdmin, Registro y App, más los componentes compartidos (`ui.tsx`, `Escaner.tsx`) y, por el mismo arreglo, Login y Platos. Los cambios propuestos se aplicaron en el mismo cierre.

**Cómo se hizo:** lectura del código y de los contrastes calculados en `.kiro/specs/identidad-y-portada/design.md`. **No** se probó con lector de pantalla, Lighthouse ni en un navegador (ver "Pendiente").

## 1. Accesibilidad (WCAG 2.1 AA)

| # | Archivo | Problema | Criterio | Cambio aplicado | Prioridad |
|---|---|---|---|---|---|
| 1 | `ui.tsx` (`Campo`) | El texto de ayuda ("Mínimo 8 caracteres", "Usa tu correo institucional") no estaba asociado al campo | 1.3.1, 3.3.2 | `aria-describedby` con `useId`. Además `className` se ignoraba y ahora se combina | Alta |
| 2 | `PanelAliado`, `PanelAdmin` | `role="tab"` sin panel ni navegación con flechas: el lector de pantalla anuncia un patrón que no funciona. Alto de 44 px | 4.1.2, regla de 48 px | Componente `Secciones`: `<nav>` con botones y `aria-current`. 48 px. El activo lleva "✓" además del color | Alta |
| 3 | `App.tsx` | Al cambiar de pantalla no cambiaba el título ni el foco (app de una sola página). El destino del enlace "Saltar al contenido" no era enfocable y el enlace no tenía posición ni color definidos | 2.4.1, 2.4.2, 2.4.3 | `useAnunciarRuta` (título por ruta y foco al contenido), `tabIndex={-1}` en `main`, estilo y posición del enlace | Alta |
| 4 | `PanelAliado` (resultado grande) | Al cerrarse, el foco se perdía | 2.4.3 | Devuelve el foco al elemento anterior | Alta |
| 5 | `MiPlato` | `aria-label` sobre un `<p>` (los lectores lo ignoran), así el código no se deletreaba. Al abrir "¿Seguro que quieres cancelar?" el foco se perdía | 4.1.2, 2.4.3 | Código visible con `aria-hidden` y versión deletreada para lectores. `autoFocus` en "Mantener" (la opción segura) | Alta |
| 6 | `Portada` | `role="status"` sobre contenido estático: anuncio innecesario al cargar. Emojis leídos en voz alta | 4.1.3 | Se quitó el rol. Emojis decorativos con `Icono` (`aria-hidden`) | Media |
| 7 | `Portada`, `Login`, `Registro` | Enlaces solos en su línea ("Entrar", "Crear cuenta", "Política de privacidad") por debajo de 48 px | Regla de 48 px | `CLASE_ENLACE` (`min-h-12`) | Media |
| 8 | `Registro`, `Donaciones` | Casillas de autorización y de donación anónima con área táctil menor a 48 px | Regla de 48 px | `min-h-12` en la etiqueta completa | Media |
| 9 | `PanelAdmin` | Tarjetas de cifras en 3 columnas fijas: se desbordan a 320 px | 1.4.10 | 2 columnas en móvil y 3 desde `sm` | Media |
| 10 | `PanelAdmin`, `PanelAliado` | Botones repetidos ("Aprobar", "Rechazar", "Confirmar donación", "Reabrir") sin contexto para un lector de pantalla | 2.4.6, 4.1.2 | `aria-label` que empieza con el texto visible e incluye la cafetería o la donación | Media |
| 11 | `Donaciones` | La barra de progreso no daba un valor legible | 4.1.2 | `aria-valuetext` ("4 de 6 entregados") | Baja |
| 12 | `Escaner.tsx` | `aria-label` sobre un `<div>` sin rol | 4.1.2 | `role="region"` | Baja |
| 13 | Varias | Emojis decorativos leídos en voz alta (📍, 🕒, 📷, ⬇️, 💛, ✅, ⏳) | 1.1.1 | `Icono` con `aria-hidden` | Baja |

**Sin cambios, ya correcto:** `lang="es-CO"`, un solo `h1` por pantalla con títulos en orden, etiquetas en todos los campos, `role="alert"` en errores y `role="status"` en avisos, alternativa de texto del QR, foco visible (azul sobre claro, blanco sobre rojo), contrastes de todas las combinaciones (tabla en `design.md`), sin animaciones, la información nunca depende solo del color (⚠️, ⏰, ✓, texto).

## 2. Lenguaje digno

**Palabras prohibidas ("pobre", "necesitado", "caridad"):** 0 hallazgos en `frontend/src`, `backend/src` y `README.md`. Ahora hay una prueba automática que lo vigila (`backend/test/lenguaje.test.ts`).

| # | Dónde | Texto anterior | Problema | Texto nuevo |
|---|---|---|---|---|
| 1 | Correo de verificación | "Tu código es 123456. Vence en 15 minutos." | Frío, sin contexto | "¡Hola! Tu código para activar tu cuenta en Plato Solidario es 123456. Vence en 15 minutos. Si no fuiste tú, puedes ignorar este mensaje." |
| 2 | Correo de nuevos cupos | "Hay 5 cupo(s) de almuerzo en…" | Jerga y "(s)" | "Hay 5 almuerzos disponibles en… Entra a Plato Solidario y reclama el tuyo cuando quieras." |
| 3 | Correo de donación confirmada | "…confirmó tu donación de 5 cupo(s) de almuerzo. Ya están disponibles." | Jerga | "¡Gracias por compartir! … confirmó tu donación: 5 almuerzos ya están disponibles para estudiantes de Univalle." |
| 4 | Correo de entrega al donante | "Ya se entregaron 3 de 5 cupos de tu donación." | Impersonal | "Tu donación ya llegó a 3 de 5 estudiantes. ¡Gracias por compartir!" |
| 5 | Correo de 1 hora | "Tu reserva en X vence en menos de 1 hora…" | Frío | "Tu plato en X te espera: la reserva vence en menos de 1 hora. Si no puedes ir, cancélala desde la app para que otra persona pueda recibirlo." |
| 6 | Recordatorio mensual | "Este mes **no recogiste** algunos platos reservados." | Culpabilizante | "¡Hola! Este mes algunos platos que reservaste se vencieron sin recogerse, y eso les pasa a muchas personas…" |
| 7 | Correos al aliado | "X ya puede publicar cupos…" / "Por ahora no pudimos aprobar…" | Seco | Agradece y, si se rechaza, indica dónde resolver dudas |
| 8 | Error de código de verificación | "Demasiados intentos." | Frío | "Hiciste varios intentos con códigos que no coinciden. Por seguridad, pide un código nuevo para continuar." |
| 9 | Errores de validación | `Revisa el campo "password"` | Nombre técnico | `Revisa el campo "contraseña"` (también inicio, fin, descripción…) |
| 10 | Donación registrada | "…los cupos quedarán disponibles." | Jerga | "¡Gracias por compartir! … los platos quedarán disponibles para estudiantes de Univalle." |
| 11 | Login | "Comida para quien la necesita…" | Describe a la persona por su carencia | "Un plato compartido, de forma digna y anónima." |
| 12 | Platos (estado vacío) | "Avisarme cuando haya cupos" | Jerga | "Avisarme cuando haya platos" |
| 13 | Mi plato (vencida) | "Tu reserva venció" | Seco, sin salida | "Tu reserva ya venció. Puedes reclamar otro plato cuando quieras" |

**Se dejaron igual a propósito:**
- "Necesito un plato" (botón de la portada): lo pidió el producto y está en primera persona, dicho por la propia persona.
- Los mensajes que ve la cafetería al validar ("Este código ya fue usado"): son breves y neutros, y no contienen datos del estudiante. Cambiarlos es lógica del backend.

## 3. Pendiente (no se pudo hacer en esta sesión)
- Prueba con lector de pantalla real (NVDA, VoiceOver, TalkBack).
- Lighthouse y zoom al 200 % / 320 px en el navegador.
- `cd frontend && npm install && npm run build` (el sandbox no tiene acceso a npm).
