# Diseño: Plato Solidario Univalle

## 1. Visión general

**Esta entrega corre solo en local.** La columna "AWS" describe la arquitectura futura (sección 7); no está implementada.

| Capa | Local (implementado y entregado) | AWS (arquitectura futura, fuera de esta entrega) |
|---|---|---|
| Frontend | React + Vite + TS + Tailwind, PWA | Amplify Hosting |
| Autenticación | Registro, código por correo y JWT HS256 propios | Cognito (grupos) + Lambda de pre-registro |
| API | Servidor `node:http` (Node 22.18 o superior, sin dependencias) | API Gateway + Lambda |
| Base de datos | SQLite (`node:sqlite`) | DynamoDB |
| Expiración | Tarea cada 60 s (`procesarTareas`) | EventBridge Scheduler (el TTL solo limpia, ver sección 7) |
| Correos | Tabla `outbox` + consola (`GET /dev/correos`) | SES |
| IaC | No aplica | CDK (TypeScript) |

```mermaid
flowchart LR
  PWA[React PWA] -- /api JWT --> API[API HTTP]
  API --> SVC[Servicios: auth, cupos, reservas, donaciones, admin]
  SVC --> DB[(SQLite)]
  TAREAS[Tarea periódica] --> SVC
  SVC --> MAIL[Outbox / consola]
```

Cada servicio recibe un `Ctx { db, config, now }`. El reloj inyectable permite probar expiración y límites diarios sin esperar.

## 2. Modelo de datos (SQLite; equivalente a las tablas de DynamoDB)

| Tabla | Campos clave |
|---|---|
| `usuarios` | id, rol, nombre?, correo (único), pass_hash, estado (pendiente_verificacion/activo; `inactivo` solo para las cuentas sintéticas del seed), notif_cupos, código de verificación con vencimiento e intentos |
| `aliados` | id, usuario_id, nombre, ubicacion_campus, horario_atencion, estado (pendiente/aprobado/rechazado) |
| `cupos` | id, aliado_id, donacion_id?, tipo, descripcion, cantidad_total, **cantidad_disponible (CHECK >= 0)**, inicio, fin, origen (donacion/excedente), fecha |
| `donaciones` | id, donante_id, aliado_id, tipo, cantidad, anonimo, estado (pendiente/confirmada), fecha |
| `reservas` | id, cupo_id, **estudiante_id (solo backend)**, codigo_corto (único), firma_qr, estado (activa/entregada/vencida/cancelada), creada_en, expira_en, aviso_1h |
| `entregas` | reserva_id, cupo_id, aliado_id, tipo, fecha. **Sin estudiante.** Es lo que alimenta lo que ve el aliado y las estadísticas |
| `configuracion` | clave/valor: límites diarios por tipo, reservas activas máximas, umbral de no recogidas |
| `recordatorios` | (estudiante_id, mes): evita enviar el recordatorio dos veces |
| `intentos_login` | (correo, fecha): fallos de inicio de sesión de los últimos 15 minutos |
| `meta` | clave/valor de texto. Hoy solo `datos_demo`, que activa el aviso "Datos de demostración" |
| `outbox` | correos simulados |

Las fechas se guardan en UTC (ISO 8601). El "día", la "semana" y el "mes" se calculan en `America/Bogota` (`src/time.ts`).

## 3. Reglas críticas

**Concurrencia (R3.5).** `reclamar` corre en una transacción `BEGIN IMMEDIATE` y descuenta con
`UPDATE cupos SET cantidad_disponible = cantidad_disponible - 1 WHERE id = ? AND cantidad_disponible > 0`.
Si `changes = 0`, responde `sin_cupos`. Es el equivalente a un `ConditionExpression` de DynamoDB. Además la columna tiene `CHECK (cantidad_disponible >= 0)`.

**QR firmado.** Contenido: `PSU1.<reservaId>.<firma>`, con `firma = HMAC-SHA256(qrSecret, reservaId|cupoId|expiraEn)` en base64url. Al validar se recalcula con los datos guardados y se compara en tiempo constante. El código corto (6 caracteres, alfabeto sin 0/O/1/I/L) es un respaldo que se busca por índice único.

**Validación (R6).** Orden de chequeo: existe y firma correcta → es de este aliado → no entregada → no cancelada → no vencida → `UPDATE ... WHERE estado = 'activa' AND expira_en > ahora` (atómico, evita doble uso). La respuesta solo contiene `valido`, `motivo` y `mensaje`.

**Límites (R4).** Se evalúan dentro de la misma transacción que la reserva: reservas activas, y reservas activas o entregadas del mismo tipo en el día local. Cancelar o vencer libera el límite.

**Expiración.** `procesarTareas` (cada 60 s): (1) vence reservas con `expira_en <= ahora` y devuelve el cupo, (2) envía el aviso de 1 hora una sola vez, (3) envía el recordatorio al llegar al umbral mensual, una vez por mes. La validación rechaza reservas vencidas aunque la tarea no haya corrido.

**Anonimato.** `estudiante_id` solo se lee en `reservas.ts` (límites, cancelar, mi reserva) y en `tareas.ts` (avisos). Ningún endpoint de aliado, donante ni admin lo consulta. Las pruebas verifican que las respuestas no lo contengan.

## 4. API REST

Prefijo `/api` (el servidor también acepta rutas sin prefijo). Errores: `{ "error": { "codigo", "mensaje" } }`.

| Método y ruta | Rol | Descripción |
|---|---|---|
| POST `/auth/registro` | público | Crea cuenta (valida dominio para estudiantes) y envía código |
| POST `/auth/verificar` | público | Activa cuenta con el código |
| GET `/salud` | público | Comprueba que la API responde |
| GET `/impacto` | público | Solo dos números agregados para la portada |
| POST `/auth/reenviar` | público | Reenvía el código |
| POST `/auth/login` | público | Devuelve JWT y perfil |
| GET `/me` | cualquiera | Perfil |
| GET `/aliados` | cualquiera | Cafeterías aprobadas |
| GET `/cupos?tipo=&aliadoId=` | estudiante | Platos disponibles |
| POST `/cupos/:id/reservas` | estudiante | Reclamar (devuelve QR y código) |
| GET `/reservas/mia` | estudiante | Reserva activa |
| DELETE `/reservas/:id` | estudiante | Cancelar |
| PUT `/me/notificaciones` | estudiante | Activar o desactivar aviso de cupos |
| POST `/donaciones` | donante | Registrar donación |
| GET `/donaciones/mias` | donante | Historial con entregados |
| GET/POST `/aliado/cupos` | aliado | Listar y publicar |
| POST `/aliado/cupos/:id/reabrir` | aliado | Reabrir cupos de donación no usados |
| GET `/aliado/donaciones/pendientes` | aliado | Donaciones por confirmar |
| POST `/aliado/donaciones/:id/confirmar` | aliado | Confirmar y definir horario |
| POST `/aliado/validar` | aliado | Validar QR o código corto |
| GET `/aliado/entregas/hoy` | aliado | Conteo de entregas recientes |
| GET `/admin/aliados`, POST `/admin/aliados/:id/aprobar` y `/rechazar` | admin | Gestión de aliados |
| GET/PUT `/admin/limites` | admin | Límites de uso |
| GET `/admin/estadisticas`, `/admin/estadisticas.csv` | admin | Estadísticas y exportación |
| GET `/dev/correos` | solo desarrollo | Correos simulados |

## 5. Flujos

```mermaid
sequenceDiagram
  actor E as Estudiante
  participant A as App
  participant B as Backend
  participant C as Cafetería
  E->>A: Toca "Reclamar mi plato"
  A->>B: POST /cupos/:id/reservas
  B->>B: Valida límites + descuento atómico del cupo
  B-->>A: QR firmado + código de 6 caracteres
  E->>C: Muestra el QR
  C->>B: POST /aliado/validar
  B-->>C: "✅ Válido: 1 almuerzo" (sin datos personales)
```

```mermaid
sequenceDiagram
  actor D as Donante
  participant B as Backend
  actor C as Cafetería
  actor E as Estudiante
  D->>B: POST /donaciones (pendiente)
  C->>B: POST /aliado/donaciones/:id/confirmar (horario)
  B->>B: Crea cupos (origen = donacion)
  B-->>D: Correo "donación confirmada"
  B-->>E: Correo de nuevos cupos (si activó el aviso)
  E->>B: Reclama y recoge
  B-->>D: Correo "N de M entregados" + historial
```

```mermaid
stateDiagram-v2
  [*] --> activa: reclamar
  activa --> entregada: validar QR
  activa --> cancelada: estudiante cancela (libera cupo)
  activa --> vencida: fin del horario (libera cupo)
```

## 6. Frontend

Rutas: `/` (portada pública; con sesión redirige al panel del rol), `/entrar`, `/registro`, `/privacidad`, `/platos`, `/mi-plato` (estudiante), `/donaciones` (donante), `/aliado` (validar, publicar, donaciones, cupos), `/admin` (estadísticas, aliados, límites).
Toques para reclamar: entrar → "Reclamar mi plato" → se muestra el QR (`/mi-plato`).
Accesibilidad: etiquetas en todos los campos, `role="status"` y `role="alert"` en mensajes, objetivos táctiles de 48 px, foco visible y enlace "Saltar al contenido".
PWA: `manifest.webmanifest` y un service worker que guarda solo la estructura de la app y nunca las respuestas de `/api`.
La cámara usa `html5-qrcode`. El QR del estudiante se dibuja con `qrcode`.

## 7. Arquitectura futura (fuera de esta entrega)

**La entrega corre solo en local.** Esta sección describe cómo se llevaría el sistema a AWS más adelante. No hay código, infraestructura ni despliegue de esto en el repositorio.

Cambios de diseño necesarios:
- **Almacenamiento:** hoy el SQL vive dentro de cada servicio. Antes de migrar hay que separar una interfaz de repositorio (no está hecha) y reemplazar SQLite por DynamoDB.
- **Reservar (R3.5):** `TransactWriteItems` agrupa varias escrituras con todo-o-nada y admite condiciones, pero dos acciones no pueden apuntar al mismo ítem. Encaja así: un `Update` de `Cupos` con `ConditionExpression: cantidadDisponible > :0` y un `Put` de `Reservas`, que son ítems distintos.
- **Expiración (R3.3):** el TTL de DynamoDB **no es un temporizador**: borra los ítems vencidos "en unos días", y mientras tanto una consulta aún puede devolverlos. Por eso liberar el cupo a tiempo requiere EventBridge Scheduler (o filtrar por `expiraEn` al consultar) y dejar el TTL solo como limpieza. Esto corrige una versión anterior de este diseño que atribuía la expiración al TTL.
- **Dominio institucional (R1.1):** un Lambda de pre-registro (*pre sign-up*) de Cognito se invoca antes de crear la cuenta y puede rechazarla, que es lo que hace hoy `registrar()` en `auth.ts`.
- **Correos:** SES en lugar de `outbox`. Sin verificar: límites de una cuenta nueva de SES.
- **Hosting:** frontend estático (por ejemplo Amplify Hosting) y backend en Lambda con API Gateway. Sin decidir y sin verificar.
- **Autenticación:** Cognito con grupos reemplaza el JWT y el login propios, incluido el límite de intentos.

**Cómo se verificó:** las afirmaciones sobre DynamoDB y Cognito se contrastaron con la documentación oficial de AWS mediante búsqueda web, **no** con un servidor MCP (no se usó MCP en esta entrega). Fuentes: [TransactWriteItems](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_TransactWriteItems.html), [TTL de DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html) y [Lambda de pre-registro de Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-lambda-pre-sign-up.html). EventBridge Scheduler y SES no se verificaron. Contenido parafraseado de esas fuentes.
