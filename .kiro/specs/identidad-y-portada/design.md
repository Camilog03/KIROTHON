# Diseño: Identidad visual, portada y presentación

> **Estado: aprobada.** Las 8 decisiones de la sección 9 fueron aprobadas.

## 1. Alcance
Cambios sobre la app existente. El backend solo recibe tres adiciones: `GET /api/impacto`, el seed realista y el límite de login. El frontend recibe el cambio de paleta, la portada y las mejoras de experiencia. No se tocan reservas, límites de uso, QR ni reglas de anonimato.

## 2. Identidad visual (R9)

Paleta `univalle` en `frontend/tailwind.config.js`. Solo el `600` se declara como constante `ROJO_PRINCIPAL`; las demás tonalidades son fijas. Si el manual de marca da otro rojo, hay que cambiar la constante, `theme-color` en `index.html`, el manifiesto e `icon.svg` (archivos estáticos que no leen la constante), y volver a verificar los contrastes.

| Token | Color | Uso |
|---|---|---|
| `univalle-50` | `#FDF2F3` | fondos suaves |
| `univalle-100` | `#FBE3E5` | etiquetas |
| `univalle-600` | `#C8102E` | encabezado, botón primario, pestaña activa |
| `univalle-700` | `#A50D26` | hover, enlaces |
| `univalle-800` | `#7F0A1D` | títulos y texto de marca |
| `univalle-900` | `#5C0715` | elemento activo del menú |

### Separación entre marca y error
| Significado | Estilo |
|---|---|
| Marca | rojo `univalle` con relleno (encabezado, botón primario, pestañas) |
| Error | fondo `#FDE8EA`, borde izquierdo `#B91C1C`, ícono ⚠️, texto `stone-900` |
| Acción destructiva | botón con contorno `red-800`, sin relleno |
| Botón secundario | contorno **neutro** `stone-800`, no rojo, para no parecerse al botón `peligro` |
| Éxito | `green-50` con texto `green-900` y borde `green-700` |
| Información | `sky-50` con texto `sky-900` |
| Validación de QR | válido: `green-100`/`green-900`; no válido: `amber-100`/`stone-900` con ⚠️ |
| Tiempo urgente (menos de 30 min) | `amber-50`/`amber-900` con ícono |

### Contrastes calculados (fórmula WCAG 2.1)
Texto normal exige 4.5:1. Bordes, íconos y foco exigen 3:1.

| Combinación | Ratio | Resultado |
|---|---|---|
| Blanco sobre `univalle-600` (encabezado, botón) | 5.88 | AA |
| Blanco sobre `univalle-700` (hover) | 7.82 | AA |
| Blanco sobre `univalle-900` | 14.03 | AA |
| `univalle-800` sobre `stone-50` (títulos) | 10.24 | AA |
| `univalle-800` sobre blanco | 10.69 | AA |
| `univalle-800` sobre `univalle-100` | 8.77 | AA |
| `univalle-700` sobre `univalle-50` | 7.14 | AA |
| `univalle-700` sobre blanco (enlaces) | 7.82 | AA |
| `univalle-600` sobre blanco (borde) | 5.88 | AA (no texto) |
| `stone-900` sobre `stone-50` (texto) | 16.74 | AA |
| `stone-700` sobre blanco (texto secundario) | 10.27 | AA |
| `stone-700` sobre `stone-50` | 9.84 | AA |
| `stone-900` sobre rosado de error `#FDE8EA` | 14.91 | AA |
| Borde de error `#B91C1C` sobre rosado | 5.52 | AA (no texto) |
| `green-900` sobre `green-50` (éxito) | 8.70 | AA |
| Borde `green-700` sobre `green-50` | 4.79 | AA (no texto) |
| `sky-900` sobre `sky-50` (información) | 8.87 | AA |
| `red-800` sobre blanco (botón peligro) | 8.31 | AA |
| `stone-800` sobre blanco (botón secundario) | 15.17 | AA |
| `green-900` sobre `green-100` (validación válida) | 8.30 | AA |
| `stone-900` sobre `amber-100` (validación no válida) | 15.71 | AA |
| `amber-900` sobre `amber-50` (tiempo urgente) | 8.75 | AA |
| Foco azul `#1D4ED8` sobre blanco | 6.70 | AA (no texto) |
| Foco azul `#1D4ED8` sobre `stone-50` | 6.42 | AA (no texto) |
| **Foco azul `#1D4ED8` sobre `univalle-600`** | **1.14** | **Falla** |
| Foco blanco sobre `univalle-600` | 5.88 | AA (no texto) |
| **Borde de campo `stone-400` (actual) sobre blanco** | **2.52** | **Falla** |
| Borde de campo `stone-500` sobre blanco | 4.80 | AA (no texto) |
| `univalle-700` sobre `stone-50` (enlaces en el fondo general) | 7.49 | AA |
| `stone-800` sobre `stone-100` (hover del botón secundario) | 13.90 | AA |
| `red-800` sobre `red-50` (hover del botón peligro) | 7.60 | AA |
| Borde `stone-500` sobre `stone-50` (campos sobre el fondo general) | 4.59 | AA (no texto) |
| Relleno `green-700` sobre `stone-200` (barra de progreso) | 3.99 | AA (no texto) |
| Relleno `univalle-600` sobre blanco (barras de demanda) | 5.88 | AA (no texto) |
| `univalle-800` sobre `univalle-50` (título de la portada) | 9.76 | AA |
| `stone-800` sobre `univalle-50` (subtítulo de la portada) | 13.85 | AA |
| `univalle-800` sobre `univalle-100` (hover "Quiero donar") | 8.77 | AA |
| `univalle-700` sobre `univalle-50` (enlace "Entrar" en la portada) | 7.14 | AA |
| Borde `amber-700` `#B45309` sobre `amber-50` (aviso de tiempo urgente) | 4.84 | AA (no texto) |
| `stone-900` sobre `stone-100` (línea "Último resultado") | 16.03 | AA |

Dos problemas detectados y su corrección:
1. El foco azul no se ve sobre el encabezado rojo. En el encabezado el foco será blanco.
2. Los bordes de campo actuales (`stone-400`) no llegan a 3:1. Pasan a `stone-500`. Es un incumplimiento que ya existía antes de este cambio.

Los ratios se calcularon con la fórmula de luminancia relativa de WCAG 2.1. Cada color nuevo que se agregue durante la implementación debe calcularse y añadirse a esta tabla.

### Tipografía
Pila del sistema (`ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif`), títulos en negrita. No se descarga ninguna fuente.

## 3. Portada e impacto (R10)
- `frontend/src/pages/Portada.tsx` en `/`, solo para usuarios sin sesión. `Inicio` en `App.tsx` deja de redirigir a `/entrar` y muestra la portada.
- `GET /api/impacto`: ruta pública en `app.ts`, consulta de solo lectura sobre `entregas` y `aliados` (mes calculado en hora de Colombia con `mesLocal`):
  ```json
  { "platosEntregadosMes": 0, "cafeteriasAliadas": 0 }
  ```
  Cabecera `Cache-Control: public, max-age=60`.
- Prueba: la respuesta tiene exactamente esas dos claves, ambos valores son enteros no negativos, y con datos sembrados no aparece ningún correo, nombre ni identificador.
- Los 3 pasos y los 3 puntos de privacidad son contenido estático. Íconos emoji, sin imágenes pesadas.
- `Registro.tsx` lee `?rol=` con `useSearchParams` y acepta solo `estudiante` o `donante`.

## 4. Experiencia (R11)
- **Cuenta regresiva:** hook `useMinutosRestantes(expiraEn)` con `setInterval` de 60 s. Una región `aria-live="polite"` separada del texto visible solo cambia al cruzar 30 y 10 minutos.
- **Donante:** la barra con `role="progressbar"` ya existe. Se añade "ya alimentó a N de M" y el mensaje de agradecimiento.
- **Encabezado:** ícono, "Plato Solidario" y "Univalle" a la izquierda; menú con textos cortos a la derecha. Sin partir en dos líneas a 360 px.
- **Resultado de validación:** capa `fixed inset-0` con `role="alertdialog"`. Se cierra con un toque o a los 3 s. Tras cerrar, el escáner se reabre si estaba activo. El último resultado queda como texto bajo el escáner.
- **Estados vacíos:** se revisan todas las páginas (Platos, MiPlato, Donaciones, PanelAliado, PanelAdmin).

### Accesibilidad aplicada en el cierre
Detalle en `docs/revision-accesibilidad-y-lenguaje.md`. Cambios de diseño que conviene recordar:
- Los paneles del aliado y del administrador usan `Secciones` (`<nav>` con botones y `aria-current`) y no `role="tab"`, porque el patrón de pestañas exige panel y navegación con flechas.
- Cada cambio de ruta actualiza `document.title` y mueve el foco al contenido (`main` con `tabIndex={-1}`).
- Los emojis decorativos se envuelven con `Icono` (`aria-hidden`). Los enlaces que están solos en su línea miden al menos 48 px (`CLASE_ENLACE`).
- Los textos de ayuda de los campos se asocian con `aria-describedby`.

## 5. Datos de demostración (R12)
- `sembrar(ctx, { demo })`. Sin `--demo`: horarios fijos de Colombia y, si ya pasaron, para mañana. Con `--demo`: de la hora redondeada actual a 4 horas después.
- Historial de 30 días: por cada día se crean cupos pasados (donación y excedente), filas en `entregas` con horas dentro de las franjas y algunas reservas `vencida`. Las reservas históricas usan una cuenta sintética de estudiante (`historial-demo@correounivalle.edu.co`) y las donaciones históricas de la comunidad, una cuenta sintética de donante (`donaciones-demo@ejemplo.com`). Ambas tienen estado `inactivo` y una contraseña aleatoria que no se guarda. El login exige `estado = 'activo'`, así que nadie puede entrar con ella.
- Cafeterías ficticias propuestas: Sazón del Lago (Plazoleta central), Rincón de Ingeniería (Edificio 350), Fogón de Salud (Facultad de Salud, pendiente de aprobación).
- `seed-cli.ts` lee `--demo` de `process.argv`.
- **Aviso "Datos de demostración" (aprobado):** el seed guarda `datos_demo = 1` en una tabla nueva `meta(clave, valor TEXT)`. No se usa `configuracion` para no mezclarlo con los límites editables. `GET /admin/estadisticas` agrega el campo `datosDemo: boolean` y el panel del administrador muestra un aviso visible cuando es verdadero. En una base sin seed, el campo es `false` y no aparece el aviso.

## 6. Límite de intentos de login (R13)
- Tabla `intentos_login(correo, fecha)`. En `login`: contar los fallos de los últimos 15 minutos del correo normalizado. Si son 5 o más, responder `429 demasiados_intentos` con los minutos restantes, sin evaluar la contraseña. Cada fallo inserta una fila, también cuando el correo no existe. Un acceso exitoso borra las filas del correo. Se limpian de forma oportunista las filas con más de 15 minutos.
- Es una comprobación previa: el flujo de login existente no cambia.
- **Riesgo conocido (aceptado para el piloto):** el bloqueo es solo por correo, así que alguien puede impedir el acceso a una cuenta ajena durante 15 minutos enviando intentos fallidos.
- **Mejora futura:** limitar por correo **y** por IP (por ejemplo, 5 intentos por correo y 20 por IP cada 15 minutos) y/o aumentar la espera de forma progresiva. En AWS lo cubre Cognito con su protección contra fuerza bruta.
- Pruebas: bloqueo al sexto intento, contraseña correcta rechazada durante el bloqueo, reinicio tras éxito, liberación a los 15 minutos (reloj inyectable) y correos inexistentes también limitados.

## 7. Versión de Node (R14)
Se probó con Node 22.24 y 24.24 (23 pruebas, todas pasan). El mínimo `22.18` sale de la documentación de Node: `node:sqlite` sin bandera desde 22.13 y ejecución de TypeScript sin bandera desde 22.18. Se actualizan `README.md`, `engines` y la `description` de `backend/package.json`.

## 8. Verificación
- Backend: `cd backend && npm test` tras cada bloque.
- Frontend: `cd frontend && npm run build` tras cada bloque. **El sandbox de Kiro Web no puede ejecutarlo** (npm bloqueado), así que lo corre el usuario y comparte la salida. Mientras tanto se comprueba la sintaxis de los `.tsx` con el compilador de TypeScript.
- Prueba de que no quedan restos: `grep -rn "emerald" frontend/src` no devuelve nada.

## 9. Decisiones de diseño (todas aprobadas)
1. El resultado de validación se puede cerrar con un toque y el último queda escrito bajo el escáner. Motivo: un resultado que desaparece solo a los 3 s puede incumplir WCAG 2.2.1 (límite de tiempo).
2. La cuenta regresiva se anuncia al lector de pantalla solo al cruzar 30 y 10 minutos.
3. El bloqueo de login por correo permite que alguien bloquee una cuenta ajena durante 15 minutos. Se acepta en el piloto.
4. El historial de 30 días usa dos cuentas sintéticas inactivas (un estudiante y un donante). Opcional: mostrar un aviso "Datos de demostración" en el panel del administrador.
5. El rojo `#C8102E` es provisional hasta tener el código del manual de marca. Hay que cambiarlo en 4 sitios.
6. Tipografía del sistema, sin descargar Inter.
7. El botón secundario usa contorno neutro y no rojo.
8. R13 y R14 se agregan a esta spec (y no a `plato-solidario`) porque nacen de este mismo pedido.
