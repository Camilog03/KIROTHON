---
name: revisar-accesibilidad
description: Revisa las páginas y componentes React de frontend/src contra WCAG 2.1 AA (labels, contraste, foco visible, role alert/status, objetivos táctiles de 48 px, textos alternativos) y propone los cambios antes de editar. Úsala cuando se cree o modifique una pantalla, o cuando pidan una auditoría de accesibilidad.
---
# Revisar accesibilidad del frontend

Objetivo: que la app la pueda usar cualquier estudiante, también con lector de pantalla, teclado o poca visión. El estándar es WCAG 2.1 AA.

**Regla de trabajo: primero propón, después edita.** No modifiques archivos hasta que la persona apruebe la lista de cambios.

## Pasos
1. Lee `.kiro/steering/diseno-ui.md` y la tabla de contrastes de `.kiro/specs/identidad-y-portada/design.md` (sección 2).
2. Revisa cada archivo de `frontend/src/pages/`, `frontend/src/ui.tsx`, `frontend/src/App.tsx` y `frontend/src/Escaner.tsx` con esta lista:
   - **Etiquetas:** cada `input`, `select` y `textarea` tiene `<label>` (o `aria-label`). Los botones solo con ícono tienen nombre accesible.
   - **Contraste:** texto normal ≥ 4.5:1; bordes, íconos y foco ≥ 3:1. Calcula el ratio con la fórmula WCAG para cada combinación nueva de clases; no lo estimes a ojo.
   - **Foco visible:** nada quita el `outline` sin reemplazo. Sobre superficies rojas el foco debe ser blanco.
   - **Mensajes:** errores con `role="alert"`; avisos y resultados con `role="status"` o `aria-live="polite"`. No anuncies cambios cada segundo.
   - **Objetivos táctiles:** botones, enlaces y casillas de al menos 48 px (`min-h-12`).
   - **Textos alternativos:** `alt` descriptivo en imágenes informativas (por ejemplo el QR); `alt=""` o `aria-hidden` en las decorativas.
   - **Color no es el único canal:** estados con texto o ícono además de color.
   - **Estructura:** un solo `h1` por pantalla, orden lógico de títulos, `lang="es-CO"`, enlace "Saltar al contenido".
   - **Teclado:** todo se puede operar sin ratón; los diálogos o pantallas completas devuelven el foco al cerrarse.
3. Entrega un informe con una tabla: archivo, línea, problema, criterio WCAG, cambio propuesto y prioridad (alta/media/baja).
4. Espera aprobación. Después aplica solo lo aprobado, con cambios mínimos.
5. Verifica con `cd frontend && npm run typecheck` y `npm run build`. Si no hay dependencias instaladas, dilo explícitamente.

## Límites
Esta revisión de código no sustituye una prueba con lector de pantalla (NVDA, VoiceOver o TalkBack) ni Lighthouse. Menciónalo en el informe.
