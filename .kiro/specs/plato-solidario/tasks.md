# Tareas: Plato Solidario Univalle

Leyenda: `[x]` hecho · `[ ]` pendiente. Esta entrega cubre la ejecución **local** (sin AWS).

## Fase 0. Base del repositorio
- [x] 0.1 Estructura `backend/`, `frontend/`, `.kiro/specs/`
- [x] 0.2 Backend sin dependencias externas (Node 24: `node:http`, `node:sqlite`, `node:test`)

## Fase 1. Infraestructura (AWS CDK) — pendiente, fuera de esta entrega
- [ ] 1.1 Proyecto CDK en `infra/` con stacks de datos, auth y API
- [ ] 1.2 Tablas DynamoDB (Usuarios, Aliados, Cupos, Donaciones, Reservas, Configuración) con TTL en `Reservas.expiraEn`
- [ ] 1.3 Cognito User Pool con grupos y Lambda de pre-registro
- [ ] 1.4 API Gateway + Lambdas, EventBridge Scheduler, SES, Amplify Hosting
- Equivalente local hecho: [x] esquema SQLite, [x] tarea periódica de expiración, [x] correo simulado

## Fase 2. Autenticación
- [x] 2.1 Validación de dominio `@correounivalle.edu.co` (`validators.ts`)
- [x] 2.2 Registro con código de verificación por correo (`auth.ts`)
- [x] 2.3 Login con JWT y middleware de roles (`app.ts`)
- [x] 2.4 Aliados en estado "pendiente" hasta aprobación
- [x] 2.5 Pruebas: dominio, flujo registro-verificación-login, 401/403

## Fase 3. Backend
- [x] 3.1 Cupos: publicar, listar con filtros, reabrir (`cupos.ts`)
- [x] 3.2 Reservas con descuento atómico, QR firmado, código corto (`reservas.ts`)
- [x] 3.3 Límites configurables y cancelación
- [x] 3.4 Expiración, aviso de 1 hora y recordatorio mensual (`tareas.ts`)
- [x] 3.5 Validación de QR/código sin datos personales
- [x] 3.6 Donaciones: registro, confirmación, historial, anonimato (`donaciones.ts`)
- [x] 3.7 Admin: aliados, límites, estadísticas y CSV (`admin.ts`)
- [x] 3.8 Notificaciones por correo (outbox)
- [x] 3.9 Pruebas: concurrencia, límites, expiración, QR (falsificado, usado, vencido, otra cafetería), anonimato de estadísticas
- [x] 3.10 Datos de prueba (`npm run seed`): 3 cafeterías, un usuario por rol, cupos y donaciones

## Fase 4. Frontend
- [x] 4.1 Proyecto Vite + React + TS + Tailwind, proxy `/api`, PWA (manifest y service worker)
- [x] 4.2 Login, registro con verificación y política de privacidad
- [x] 4.3 Estudiante: lista con filtros, reclamar, QR con código de respaldo, cancelar, aviso de cupos
- [x] 4.4 Donante: formulario e historial con progreso
- [x] 4.5 Aliado: escáner QR, código manual, publicar, confirmar donaciones, mis cupos
- [x] 4.6 Admin: aliados, límites, estadísticas y CSV
- [ ] 4.7 Pruebas automáticas del frontend (pendiente)
- [ ] 4.8 Auditoría de accesibilidad con lector de pantalla y Lighthouse (pendiente, manual)

## Fase 5. Documentación
- [x] 5.1 `README.md` en español con ejecución local
- [ ] 5.2 Sección de despliegue en AWS (cuando exista la Fase 1)

## Siguientes pasos sugeridos
1. Probar el flujo completo en el navegador (ver README).
2. Revisar el texto de la política de privacidad con la oficina jurídica.
3. Empezar la Fase 1 con CDK cuando se decida pasar a AWS.
