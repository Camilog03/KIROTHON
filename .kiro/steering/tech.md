---
inclusion: always
---
# Stack técnico

## Backend (`backend/`)
- **Node.js 22.18 o superior** (probado con 22.24 y 24.24). Sin dependencias externas: no hay `npm install` y no se deben agregar paquetes sin una razón fuerte.
  Por qué: el backend usa `node:http`, `node:sqlite` (sin bandera desde 22.13) y ejecuta TypeScript directamente (sin bandera desde 22.18). Menos dependencias significan menos superficie de ataque y arranque inmediato.
- **TypeScript con tipos borrables**: importa con extensión `.ts` (`import { x } from './auth.ts'`), usa `import type`, y no uses `enum`, `namespace` ni propiedades de parámetro en constructores (Node solo borra tipos, no transforma código).
- **Base de datos:** SQLite con `node:sqlite` (`DatabaseSync`). Las escrituras críticas van en `transaccion()` (`BEGIN IMMEDIATE`).
- **Pruebas:** `node:test` y `node:assert/strict`, con base `:memory:` y reloj inyectable (`ctx.now`, `ctx.avanzar` en los helpers). No uses `Date.now()` directo en la lógica: usa `ctx.now()`, así se prueban vencimientos sin esperar.
- **Autenticación local:** JWT HS256 propio y contraseñas con scrypt (`security.ts`). Equivale a Cognito para el desarrollo local.

## Frontend (`frontend/`)
- React 18 + Vite 5 + TypeScript (estricto) + Tailwind CSS 3, react-router 6, PWA (manifest + service worker que nunca guarda `/api`).
- QR: `qrcode` para dibujar y `html5-qrcode` para escanear.
- En desarrollo, Vite envía `/api` a `http://localhost:3001`.

## Comandos
| Qué | Comando |
|---|---|
| Instalar el frontend (raíz del repo) | `npm run instalar` |
| Demo completa: datos + API + web (raíz) | `npm run demo` |
| Pruebas del backend (raíz o `backend/`) | `npm test` |
| Datos de prueba | `cd backend && npm run seed` |
| Backend en desarrollo | `cd backend && npm run dev` |
| Tipos del frontend | `cd frontend && npm run typecheck` |
| Build del frontend | `cd frontend && npm run build` |
| Frontend en desarrollo | `cd frontend && npm run dev` |

Antes de dar una tarea por terminada, deben pasar `npm test` (backend) y `npm run build` (frontend).

## Configuración y secretos
- Toda la configuración sale de **variables de entorno** (`backend/src/config.ts`): `PORT`, `DB_PATH`, `JWT_SECRET`, `QR_SECRET`, `LOG_CORREOS`, `CORS_ORIGIN`, `NODE_ENV`.
- Nunca escribas claves, tokens ni contraseñas en el código, la documentación ni los archivos de configuración de Kiro. En producción `JWT_SECRET` y `QR_SECRET` son obligatorios. Los valores `dev-...` de `config.ts` son solo para desarrollo local.
- Las contraseñas de los usuarios de prueba del seed son datos ficticios de demostración, no credenciales reales.

## Trabajo futuro (fuera de esta entrega)
La entrega corre solo en local. La arquitectura futura en AWS (Cognito, DynamoDB, EventBridge Scheduler, SES y hosting del frontend) está descrita en `.kiro/specs/plato-solidario/design.md`, sección 7. No hay nada de eso implementado. Mantén la lógica de negocio separada del almacenamiento para facilitar esa migración.
