# Tareas: Identidad visual, portada y presentación

> **Estado: aprobada y ejecutada** (M1 a M5, C1 a C4 y C6). Pendiente solo la verificación manual (C5 y el criterio de los 10 segundos).

Leyenda: `[x]` hecho · `[ ]` pendiente.
Después de cada bloque: `cd backend && npm test` y `cd frontend && npm run build` (este último lo corre el usuario si el entorno no tiene npm).
El despliegue en AWS (antes "M6") quedó fuera de alcance: esta entrega corre solo en local.

## M1. Identidad visual (R9)
- [x] M1.1 Paleta `univalle` en `tailwind.config.js` con la constante `ROJO_PRINCIPAL`
- [x] M1.2 Reemplazar todas las clases `emerald-*` (`ui.tsx`, `App.tsx`, `Escaner.tsx` y `pages/*`)
- [x] M1.3 Alertas de error con ⚠️, éxito en verde, información en azul, botón `peligro` con contorno y botón secundario neutro
- [x] M1.4 Fondo `stone-50`, tipografía del sistema, títulos en negrita
- [x] M1.5 `theme-color`, `theme_color` del manifiesto e `icon.svg` nuevo (plato y corazón blancos sobre `#C8102E`)
- [x] M1.6 Foco azul en fondos claros y blanco sobre rojo; bordes de campo a `stone-500`
- [x] M1.7 Validar cada combinación nueva y actualizar la tabla de contrastes de `design.md`
- [x] M1.8 Comprobar que `grep -rn emerald frontend/src` no devuelve nada

## M2. Portada pública (R10)
- [x] M2.1 `GET /api/impacto` en el backend y su prueba (solo dos claves, ambas números)
- [x] M2.2 `Portada.tsx` con título, botones, "¿Cómo funciona?", privacidad, contador y pie
- [x] M2.3 `Inicio` en `App.tsx` muestra la portada sin sesión
- [x] M2.4 `?rol=estudiante|donante` en `Registro.tsx`, ignorando otros valores

## M3. Experiencia (R11)
- [x] M3.1 Cuenta regresiva en `MiPlato.tsx`
- [x] M3.2 Mensaje de impacto y agradecimiento en `Donaciones.tsx`
- [x] M3.3 Encabezado con identidad, sin partirse a 360 px (la revisión visual a 360 px es parte de C5)
- [x] M3.4 Revisión de estados vacíos en todas las páginas
- [x] M3.5 Resultado de validación a pantalla casi completa, 3 s, cierre con toque y último resultado visible

## M4. Datos de demostración (R12)
- [x] M4.1 Horarios en `America/Bogota`, pasados → mañana
- [x] M4.2 Modo `npm run seed -- --demo`
- [x] M4.3 Historial de 30 días con cuenta sintética inactiva
- [x] M4.4 Prueba del seed: horarios válidos, historial presente y ninguna respuesta pública con datos personales
- [x] M4.5 Aviso "Datos de demostración" en el panel del admin (`meta.datos_demo` y `datosDemo` en estadísticas)
- [x] M4.6 README: cafeterías ficticias y modo demo

## M5. Correcciones menores (R13 y R14)
- [x] M5.1 README y `engines` de `backend/package.json` a `>=22.18` (y su `description`); anotar que se probó con Node 22.24 y 24.24
- [x] M5.2 Límite de intentos de login con sus pruebas
- [x] M5.3 README: recorrido sugerido que empieza por la portada

## Cierre de calidad (accesibilidad y lenguaje)
- [x] C1 Revisión de accesibilidad (procedimiento de la skill `revisar-accesibilidad`) sobre Portada, MiPlato, Donaciones, PanelAliado, PanelAdmin, Registro y App: 13 hallazgos corregidos
- [x] C2 Revisión de lenguaje (procedimiento de la skill `lenguaje-digno`) sobre textos visibles y correos: 13 textos mejorados y prueba `lenguaje.test.ts`
- [x] C3 `cd backend && npm test`: 42 pruebas pasan con Node 22.24 y 24.24
- [x] C4 Bitácora `docs/uso-de-kiro.md` e informe `docs/revision-accesibilidad-y-lenguaje.md`
- [ ] C5 Revisión con lector de pantalla, Lighthouse y zoom — **Pendiente de verificación manual**
- [x] C6 `cd frontend && npm install && npm run build` — verificado por el equipo en su computador: compila sin errores

## Criterios de aceptación finales
- [x] No queda ninguna clase `emerald-*` en el frontend (`grep -rn emerald frontend` → 0)
- [ ] Un usuario sin sesión que entra a `/` ve la portada, entiende el problema y sabe qué hacer en menos de 10 segundos — **Pendiente de verificación manual**
- [x] Los errores se distinguen claramente de los elementos de marca (por código; la revisión visual es parte de C5)
- [x] Todas las combinaciones de color cumplen contraste AA y están en `design.md`
- [x] Los horarios de la demo son realistas
- [x] `npm test` del backend (42 pruebas, Node 22.24 y 24.24) y `npm run build` del frontend (verificado por el equipo en su computador): pasan
- [x] Este `tasks.md` queda actualizado con lo hecho y lo pendiente
