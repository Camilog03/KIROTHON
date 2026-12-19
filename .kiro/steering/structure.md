---
inclusion: always
---
# Estructura del repositorio

```
.kiro/specs/plato-solidario/   requirements.md (EARS), design.md, tasks.md
.kiro/steering|hooks|skills|settings/   configuración de Kiro
backend/src/    lógica y API (sin dependencias)
backend/test/   pruebas con node:test
backend/data/   base SQLite local (ignorada por git)
frontend/src/   app React (pages/ = pantallas)
docs/           documentación del proyecto (uso-de-kiro.md)
```

## Backend: una responsabilidad por módulo
| Módulo | Responsabilidad |
|---|---|
| `app.ts` | Servidor HTTP, tabla de rutas, autenticación por JWT y control de roles. No contiene reglas de negocio |
| `server.ts` | Arranque y tarea periódica cada 60 s |
| `config.ts` | Lee variables de entorno |
| `db.ts` | Esquema SQLite, `transaccion()`, ayudantes `get/all/run`, límites por defecto |
| `auth.ts` | Registro (valida dominio), verificación por código, login, perfil, notificaciones |
| `cupos.ts` | Publicar, listar disponibles, reabrir cupos de donación, aviso de nuevos cupos |
| `reservas.ts` | Reclamar (descuento atómico y límites), cancelar, mi reserva, validar QR o código |
| `donaciones.ts` | Registrar, historial del donante, pendientes y confirmación del aliado |
| `admin.ts` | Aliados, límites, estadísticas agregadas y CSV |
| `tareas.ts` | Vencer reservas, aviso de 1 hora, recordatorio mensual |
| `security.ts` | scrypt, JWT, firma HMAC del QR, códigos aleatorios |
| `validators.ts` | Dominio institucional, tipos, roles y validación de entradas |
| `time.ts` | Día, semana, mes y hora en `America/Bogota` (UTC-5) |
| `mailer.ts` | Correo simulado (tabla `outbox` y consola) |
| `errors.ts` | `HttpError(status, codigo, mensaje)` |
| `seed.ts`, `seed-cli.ts` | Datos de demostración |

Regla de dependencias: `app.ts` llama a los servicios; los servicios reciben `Ctx { db, config, now }` y no importan `app.ts`. Los mensajes de error van en español y con tono cálido.

## Frontend
- `api.ts`: `fetch` a `/api`, token en `localStorage`, formateo de horas en hora de Colombia.
- `auth.tsx`: contexto de sesión. `ui.tsx`: componentes base (botón, campo, alerta, tarjeta) y `useCarga`.
- `App.tsx`: rutas y rutas protegidas por rol. `pages/`: una pantalla por archivo. `Escaner.tsx`: cámara.

## Convenciones
- Nombres de dominio en español (cupo, reserva, aliado), como en la especificación.
- Todo cambio de comportamiento actualiza la spec y trae su prueba.
