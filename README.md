# 🍽️ Plato Solidario Univalle

**Problema.** Muchos estudiantes de la Universidad del Valle (sede Meléndez, Cali) pasan el día en el campus sin comer bien. La ayuda que existe es informal: quien la necesita no la pide por vergüenza, los donantes no saben a quién ayudar, las cafeterías botan excedentes y Bienestar Universitario no tiene datos.
**Solución.** Un banco de alimentos estudiantil digital: donantes y cafeterías ofrecen platos, y el estudiante reclama uno en pocos toques y lo recoge con un QR. Es **digno y anónimo**: la cafetería y el donante nunca ven nombre, correo ni código estudiantil. Es **solo en local** y no maneja dinero.

[Capturas](#capturas) · [Inicio rápido](#inicio-rápido) · [Usuarios de prueba](#usuarios-de-prueba) · [Recorrido de 5 minutos](#recorrido-sugerido-para-el-jurado-5-minutos) · [Cómo usamos Kiro](#cómo-usamos-kiro) · [Privacidad](#privacidad-y-anonimato) · [Pruebas](#pruebas) · [Trabajo futuro](#trabajo-futuro) · [Problemas comunes](#problemas-comunes)

## Capturas

| Portada | Estudiante con su QR |
|---|---|
| ![Portada de Plato Solidario](docs/capturas/01-portada.png) | ![Pantalla del estudiante con el QR](docs/capturas/02-estudiante-qr.png) |
| **Panel del aliado (validación)** | **Panel del administrador** |
| ![Panel del aliado validando un código](docs/capturas/03-panel-aliado.png) | ![Panel del administrador con estadísticas](docs/capturas/04-panel-admin.png) |

## Inicio rápido

Necesitas **Node.js 22.18 o superior** (`node -v`). Si no lo tienes: <https://nodejs.org/>.

```bash
git clone https://github.com/Camilog03/KIROTHON.git
cd KIROTHON

npm run instalar      # 1. instala las dependencias del frontend (el backend no tiene)
npm run demo          # 2. crea los datos de demostración y arranca API y web juntas
```

3. Abre **<http://localhost:5173>**.

`npm run demo` muestra `[api]` y `[web]` en la misma terminal y se detiene con **Ctrl+C**. Cada vez que lo ejecutas reemplaza la base de datos y deja los cupos vigentes desde la hora actual redondeada hasta 4 horas después (por ejemplo, de 2:00 p.m. a 6:00 p.m.), así que funciona a cualquier hora.

> **Versión de demostración:** los correos no se envían. Al registrar una cuenta nueva, el código de verificación aparece en pantalla y también en la terminal (`[api]`).

## Usuarios de prueba

Contraseña de todos: `Univalle2025!` (datos ficticios).

| Rol | Correo | Qué hace |
|---|---|---|
| Estudiante | `estudiante1@correounivalle.edu.co` y `estudiante2@correounivalle.edu.co` | Ve platos, reclama y recibe el QR |
| Donante | `donante@ejemplo.com` | Registra donaciones y ve cuántas se entregaron |
| Aliado (aprobado) | `aliado1@ejemplo.com` (Sazón del Lago), `aliado2@ejemplo.com` (Rincón de Ingeniería) | Publica cupos, confirma donaciones y valida códigos |
| Aliado (pendiente) | `aliado3@ejemplo.com` (Fogón de Salud) | No puede operar hasta que el admin lo apruebe |
| Administrador | `admin@ejemplo.com` | Aprueba aliados, fija límites y ve estadísticas |

Las cafeterías, ubicaciones, donaciones y el historial de 30 días son **inventados** para la demostración. El panel del administrador lo avisa con "Datos de demostración".

## Recorrido sugerido para el jurado (5 minutos)

Usa dos ventanas: una normal y una privada, para tener dos sesiones a la vez.

1. **Portada (30 s).** Abre <http://localhost:5173> sin iniciar sesión. Se entiende el problema, cómo funciona, la privacidad y el contador de platos entregados este mes.
2. **El estudiante reclama (1 min).** "Necesito un plato" → entra como `estudiante1@correounivalle.edu.co` → **Platos** → "Reclamar mi plato". Aparecen el **QR**, la cuenta regresiva y un **código de 6 caracteres**. Con la sesión iniciada, reclamar toma un solo toque desde la lista.
3. **El aliado valida (1 min).** En la ventana privada, entra como `aliado1@ejemplo.com` → **Validar entrega** → escribe el código de 6 caracteres. Resultado: **"✅ Válido: 1 almuerzo"** y nada más: ningún dato del estudiante. Repite el mismo código y verás **"⚠️ No válido"** porque ya fue usado.
4. **El donante dona (1 min).** Entra como `donante@ejemplo.com` → registra, por ejemplo, 3 almuerzos en Sazón del Lago (puedes marcar "anónima"). Luego, como `aliado1@ejemplo.com` → **Donaciones** → "Confirmar donación". Los cupos aparecen para los estudiantes y el donante ve el avance ("ya alimentó a N de M estudiantes").
5. **El administrador ve las cifras (1 min).** Entra como `admin@ejemplo.com` → **Estadísticas** (entregados por día, semana y mes, donados contra usados, horas de mayor demanda) → aprueba a `aliado3` en **Aliados** → **Exportar a CSV**. Ninguna cifra permite saber qué estudiante reclamó qué plato.

Extra: crea una cuenta nueva con "Crear cuenta" y mira cómo se muestra el código de verificación en pantalla.

## Cómo usamos Kiro

Resumen. La bitácora completa, con evidencia y lo que falta comprobar, está en [`docs/uso-de-kiro.md`](docs/uso-de-kiro.md). Todo el proceso está en la carpeta [`.kiro/`](.kiro), incluida en el repositorio. La construcción se hizo en **Kiro Web**.

### Specs (desarrollo guiado por especificaciones)
- **Qué hicimos:** dos specs con `requirements.md` (EARS), `design.md` y `tasks.md`: [`plato-solidario`](.kiro/specs/plato-solidario) (R1 a R8) e [`identidad-y-portada`](.kiro/specs/identidad-y-portada) (R9 a R14).
- **Cómo revisamos cada fase:** requisitos → diseño → tareas, y antes de programar presentamos la spec y la aprobamos. Cada bloque de tareas terminó con las pruebas en verde y las casillas marcadas.
- **Para qué:** acordar el alcance antes de escribir código y comprobar al final que el código hace lo que dicen las specs.
- **Ejemplo concreto:** al calcular los contrastes de la paleta roja se detectaron dos fallos de accesibilidad *antes* de programar (el foco azul sobre el encabezado rojo y los bordes de los campos). Quedaron en [`design.md`](.kiro/specs/identidad-y-portada/design.md), sección 2, y se corrigieron.

### Steering
Cinco archivos en [`.kiro/steering/`](.kiro/steering). Cada regla explica su porqué.

| Archivo | Se carga | Para qué existe |
|---|---|---|
| `product.md` | siempre (`always`) | Que Kiro recuerde el problema, los roles, los principios y las palabras prohibidas |
| `tech.md` | siempre | Stack sin dependencias, comandos y que la configuración solo viene de variables de entorno |
| `structure.md` | siempre | Qué hace cada módulo, para no mezclar responsabilidades |
| `privacidad-y-anonimato.md` | al abrir `backend/src/**/*.ts` (`fileMatch`) | Proteger la promesa central: `estudiante_id` solo en `reservas.ts` y `tareas.ts` |
| `diseno-ui.md` | al abrir `frontend/src/**/*.tsx` (`fileMatch`) | Paleta de Univalle, rojo de marca frente a rojo de error y accesibilidad |

**Ejemplo concreto:** la regla de [`privacidad-y-anonimato.md`](.kiro/steering/privacidad-y-anonimato.md) se comprobó con `grep` y la vigilan las pruebas de `backend/test/api.test.ts`.

### Hooks
Dos hooks de tipo `command` en [`.kiro/hooks/`](.kiro/hooks):
- `pruebas-backend.json`: al guardar `backend/src/*.ts` o `backend/test/*.ts`, ejecuta `cd backend && npm test`.
- `typecheck-frontend.json`: al guardar `frontend/src/*.ts(x)`, ejecuta `cd frontend && npm run typecheck`.

Son de tipo `command` porque se ejecutan en local, sin modelo de lenguaje y **sin gastar créditos**. Funcionan en el **IDE y el CLI de Kiro**; no se ejecutan en Kiro Web, donde se hizo la construcción. **Ejemplo concreto:** si al guardar `backend/src/reservas.ts` se rompe el descuento de cupos, el hook corre las pruebas y falla la de concurrencia. Las capturas de ese comportamiento están pendientes; ver `docs/uso-de-kiro.md`.

### Skills
Tres skills en [`.kiro/skills/`](.kiro/skills): `revisar-accesibilidad`, `lenguaje-digno` y `verificar-anonimato`.
- **Uso real:** `revisar-accesibilidad` y `lenguaje-digno` se aplicaron al cierre de `identidad-y-portada`. **En Kiro Web se siguieron a mano**, leyendo cada `SKILL.md` y sus pasos; no se activaron por el mecanismo automático de Kiro. Resultado: 13 hallazgos de accesibilidad y 13 textos mejorados, en [`docs/revision-accesibilidad-y-lenguaje.md`](docs/revision-accesibilidad-y-lenguaje.md), más una prueba que vigila las palabras prohibidas.
- **Sin usar:** `verificar-anonimato`.

### MCP
**No usamos MCP.** Se evaluó un servidor de documentación de AWS para un despliegue que quedó fuera de alcance, y lo retiramos: `mcp.json` está vacío y sin claves.

### Powers
_Pendiente: el equipo completa cuál power instaló y para qué, o escribe "No usamos powers"._

### Modos del chat
- **Spec:** para las funcionalidades.
- **Default:** para la configuración.
- **Supervised:** para revisar cada cambio.

## Privacidad y anonimato

- Aliados y donantes nunca ven nombre, correo ni código del estudiante; solo un QR temporal firmado.
- La tabla `entregas` (lo que ve el aliado) guarda el ID de la reserva, nunca el del estudiante. El vínculo estudiante-reserva solo lo usa el backend para aplicar los límites de uso.
- Las estadísticas son agregadas: no se puede saber qué estudiante reclamó qué plato. El único endpoint público que devuelve datos (`/impacto`) entrega solo dos números.
- Se pide autorización para el tratamiento de datos (Ley 1581 de 2012) al registrarse, y hay una política de privacidad dentro de la app. **Es un texto de ejemplo:** la oficina jurídica de la universidad debe revisarlo antes de un piloto real.
- Seguridad: JWT con roles, QR firmado con HMAC-SHA256, contraseñas con scrypt y límite de 5 intentos de inicio de sesión por correo cada 15 minutos.

## Pruebas

```bash
npm test      # 42 pruebas del backend, sin instalar nada
```

| Archivo | Pruebas | Qué cubre |
|---|---|---|
| `reservas.test.ts` | 10 | Concurrencia (20 estudiantes, 1 cupo), límites de uso, expiración, aviso de 1 hora, recordatorio mensual, validación de QR (falsificado, usado, vencido, de otra cafetería) |
| `api.test.ts` | 7 | Roles y autenticación, registro con verificación, flujo completo, donaciones, anonimato de estadísticas, `/impacto` |
| `seed.test.ts` | 7 | Horarios realistas, modo demo, historial de 30 días |
| `login.test.ts` | 6 | Límite de intentos de inicio de sesión |
| `validators.test.ts` | 4 | Dominio `@correounivalle.edu.co` |
| `seguridad.test.ts` | 4 | Contraseñas, JWT y QR firmado |
| `lenguaje.test.ts` | 3 | Ninguna palabra que estigmatice en los textos del backend |
| `impacto.test.ts` | 1 | El contador solo cuenta el mes actual, en hora de Colombia |

Se probaron con Node 22.24 y 24.24. El frontend no tiene pruebas automáticas todavía (ver [Trabajo futuro](#trabajo-futuro)); sí se comprueba que compila con `npm --prefix frontend run build`.

## Trabajo futuro

- **Despliegue en AWS:** Amplify, Lambda, DynamoDB, Cognito y SES. La arquitectura prevista y sus fuentes están en [`design.md`](.kiro/specs/plato-solidario/design.md), sección 7. Esta entrega corre solo en local.
- Notificaciones push en la PWA.
- Pruebas automáticas del frontend.
- Revisión de accesibilidad con lector de pantalla, Lighthouse y zoom.
- Medir que la lista de platos cargue en menos de 2 s con 4G.

## Problemas comunes

| Síntoma | Qué hacer |
|---|---|
| "Necesitas Node.js 22.18 o superior" | Instala la versión LTS desde <https://nodejs.org/> y abre una terminal nueva. Revisa con `node -v`. |
| "Faltan las dependencias del frontend" | Ejecuta primero `npm run instalar`. |
| "El puerto 3001 (o 5173) está ocupado" | Hay otra copia de la demo u otro programa. Ciérralo (Ctrl+C en su terminal). Para ver quién lo usa: `lsof -i :3001` en Mac y Linux, o `netstat -ano \| findstr :3001` en Windows. |
| No aparecen platos, o dicen que ya terminaron | Los cupos de la demo duran 4 horas. Ejecuta `npm run demo` otra vez. |
| La cámara no abre al validar | El navegador solo la permite en `localhost` o HTTPS. Usa `http://localhost:5173` y acepta el permiso. |
| La página carga pero no hay datos | Revisa que la terminal muestre `[api]` sin errores. |

## Apéndice

**Estructura:** `backend/` (API sin dependencias), `frontend/` (React), `scripts/demo.mjs` (arranque de la demo), `.kiro/` (specs, steering, hooks, skills), `docs/` (bitácora de Kiro, informe de accesibilidad y capturas).

**Variables de entorno del backend** (todas opcionales en local):

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3001` | Puerto de la API |
| `DB_PATH` | `backend/data/plato.db` | Archivo SQLite |
| `JWT_SECRET`, `QR_SECRET` | valores de desarrollo | Firma de sesiones y QR. **Obligatorios** si `NODE_ENV=production` |
| `LOG_CORREOS` | `true` | `false` silencia los correos en la terminal |

**Otros comandos:** `cd backend && npm run seed` (datos con horarios normales y sin arrancar nada) y `cd backend && npm run dev` (solo la API, con recarga). Los correos simulados también se ven en <http://localhost:3001/dev/correos>.
