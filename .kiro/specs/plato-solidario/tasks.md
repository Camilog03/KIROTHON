# Tareas: Plato Solidario Univalle

Leyenda: `[x]` hecho · `[ ]` pendiente.
**Esta entrega cubre solo la ejecución local (sin AWS).** Lo marcado como "fuera de alcance" es trabajo futuro y no debe leerse como pendiente de esta entrega.

## Fase 0. Base del repositorio
- [x] 0.1 Estructura `backend/`, `frontend/`, `.kiro/specs/`
- [x] 0.2 Backend sin dependencias externas (Node 22.18 o superior: `node:http`, `node:sqlite`, `node:test`)

## Fase 1. Infraestructura en AWS (CDK, Cognito, DynamoDB, Amplify) — Fuera de alcance de esta entrega: trabajo futuro
Se conserva como camino a producción. Nada de esto está implementado, y los equivalentes locales ya cubren cada necesidad.
- [ ] 1.1 Proyecto CDK en `infra/` con stacks de datos, auth y API
- [ ] 1.2 Tablas DynamoDB (Usuarios, Aliados, Cupos, Donaciones, Reservas, Configuración); liberar cupos con EventBridge Scheduler y usar el TTL en `Reservas.expiraEn` solo como limpieza (ver `design.md`, sección 7)
- [ ] 1.3 Cognito User Pool con grupos y Lambda de pre-registro
- [ ] 1.4 API Gateway + Lambdas, EventBridge Scheduler, SES y hosting del frontend (Amplify Hosting u otro)
- Equivalente local ya hecho: [x] esquema SQLite, [x] tarea periódica de expiración, [x] correo simulado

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
- [x] 3.10 Datos de prueba (`npm run seed` y `npm run seed -- --demo`): 3 cafeterías, un usuario por rol, cupos, donaciones y 30 días de historial

## Fase 4. Frontend
- [x] 4.1 Proyecto Vite + React + TS + Tailwind, proxy `/api`, PWA (manifest y service worker)
- [x] 4.2 Login, registro con verificación y política de privacidad
- [x] 4.3 Estudiante: lista con filtros, reclamar, QR con código de respaldo, cancelar, aviso de cupos
- [x] 4.4 Donante: formulario e historial con progreso
- [x] 4.5 Aliado: escáner QR, código manual, publicar, confirmar donaciones, mis cupos
- [x] 4.6 Admin: aliados, límites, estadísticas y CSV
- [ ] 4.7 Pruebas automáticas del frontend (pendiente)
- [ ] 4.8 Auditoría de accesibilidad con lector de pantalla y Lighthouse (pendiente de verificación manual; ver tarea C5 de `identidad-y-portada`)
- [ ] 4.9 Medir NF4: la lista de platos carga en menos de 2 s con 4G (pendiente de verificación manual)

## Fase 5. Documentación
- [x] 5.1 `README.md` en español con ejecución local
- [ ] 5.2 Sección de despliegue en AWS — Fuera de alcance de esta entrega (depende de la Fase 1)

## Fase 6. Entrega para el Kirothon (solo local)
- [x] 6.1 `package.json` en la raíz con `npm run instalar`, `npm run demo` y `npm test` (sin dependencias nuevas)
- [x] 6.2 `scripts/demo.mjs`: verifica Node 22.18 o superior, reinicia los datos en modo demo y arranca `[api]` y `[web]` juntos; Ctrl+C detiene los dos
- [x] 6.3 Versión de demostración: el código de verificación se muestra en pantalla con la franja "Versión de demostración: los correos no se envían"
- [x] 6.4 `README.md` ordenado para la calificación, con "Cómo usamos Kiro"
- [x] 6.5 Lista de capturas pendientes en `docs/capturas/LEEME.md`
- [x] 6.6 Revisión final: sin secretos ni bases de datos versionados, `.kiro` incluido, `mcp.json` sin claves, pruebas verdes
- [ ] 6.7 Tomar las capturas de `docs/capturas/` (manual)
- [ ] 6.8 Subir `frontend/package-lock.json` al repositorio (manual: este entorno no tiene npm)
- [ ] 6.9 Completar la línea de Powers del README (manual)
- [ ] 6.10 Fusionar el PR #2 a `main` (manual)

## Siguientes pasos (trabajo futuro)
1. Pruebas automáticas del frontend.
2. Revisar con la oficina jurídica el texto de la política de privacidad.
3. Si se decide pasar a AWS, empezar por la Fase 1 y crear una spec de despliegue.
