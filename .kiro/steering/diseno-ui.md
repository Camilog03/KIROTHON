---
inclusion: fileMatch
fileMatchPattern: "frontend/src/**/*.tsx"
---
# Diseño de la interfaz

## Paleta de Univalle (rojo institucional)
Se define en `frontend/tailwind.config.js` como `theme.extend.colors.univalle` (requisito R9 de la spec `.kiro/specs/identidad-y-portada/`). El rojo principal vive en una sola constante, para cambiarlo cuando se tenga el código oficial del manual de marca.

| Token | Color | Uso |
|---|---|---|
| `univalle-50` | `#FDF2F3` | fondos suaves |
| `univalle-100` | `#FBE3E5` | etiquetas |
| `univalle-600` | `#C8102E` | encabezado y botón primario |
| `univalle-700` | `#A50D26` | hover, estados activos y enlaces |
| `univalle-800` | `#7F0A1D` | títulos y texto de marca |
| `univalle-900` | `#5C0715` | elemento activo del menú |

> Estado actual: la migración a `univalle-*` está hecha (tarea M1 de `.kiro/specs/identidad-y-portada/tasks.md`) y no queda ninguna clase `emerald-*`. No las vuelvas a introducir: usa `univalle-*`, `green-*` (éxito), `sky-*` (información) y los colores `alerta-*` (error).

## El rojo de marca no es el rojo de error
En una app el rojo también significa "error". Para no confundirlos:
- **Error:** fondo rosado claro, borde izquierdo, ícono ⚠️ y texto oscuro.
- **Botón `peligro`** (por ejemplo "Sí, cancelar"): solo contorno, sin relleno rojo.
- **Éxito:** verde suave (`green-*`). **Información:** azul suave (`sky-*`).
- **Validación de QR:** válido en verde, no válido con ⚠️.
- Fondo general `stone-50`, no blanco puro.

## Accesibilidad (WCAG 2.1 AA, obligatoria)
- Contraste mínimo 4.5:1 en texto normal y 3:1 en bordes, íconos y foco. Los contrastes verificados están en `.kiro/specs/identidad-y-portada/design.md`, sección 2.
- Objetivos táctiles de al menos 48 px (`min-h-12`).
- Todo campo con `<label>`; imágenes con `alt`; mensajes con `role="alert"` (errores) o `role="status"` (avisos).
- Foco visible siempre. Azul `#1D4ED8` sobre fondos claros y blanco sobre superficies rojas (el azul sobre el rojo tiene solo 1.14:1).
- Bordes de campos en `stone-500` o más oscuro (`stone-400` no llega a 3:1).
- Nunca comuniques algo solo con color: añade texto o ícono.
- Navegable con teclado y lector de pantalla; `lang="es-CO"`.

## Tono y lenguaje
Cálido, cercano y respetuoso, en español colombiano. Nunca "pobre", "necesitado" ni "caridad". Usa "Reclamar mi plato", "Plato disponible". Los estados vacíos son amables y proponen una acción ("Por ahora no hay platos disponibles. ¿Quieres que te avisemos?").

## Móvil primero y rendimiento
Diseña para 360 px de ancho y datos móviles limitados: fuentes del sistema, sin imágenes pesadas, sin librerías de UI adicionales.
