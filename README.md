# 🍽️ Plato Solidario Univalle

Banco de alimentos estudiantil digital para la Universidad del Valle (sede Meléndez, Cali).
Conecta de forma **digna y anónima** a estudiantes que necesitan almorzar con donantes y cafeterías aliadas.

Esta versión corre **100 % en tu computador**, sin servicios de AWS(Con posible implementacion en Amplify).

- Especificación: [`.kiro/specs/plato-solidario/`](.kiro/specs/plato-solidario) (`requirements.md`, `design.md`, `tasks.md`)
- Backend: `backend/` (Node 24, sin dependencias externas, SQLite)
- Frontend: `frontend/` (React + Vite + TypeScript + Tailwind, PWA)

## Requisitos

- **Node.js 24 o superior** (el backend usa `node:sqlite` y ejecuta TypeScript directamente). Revisa con `node -v`.
- npm 10 o superior.

## Puesta en marcha (paso a paso)

### 1. Backend

```bash
cd backend
npm run seed     # crea la base de datos con datos de prueba (reemplaza la anterior)
npm run dev      # API en http://localhost:3001 (se reinicia al guardar cambios)
```

No hay que ejecutar `npm install`: el backend no tiene dependencias.

### 2. Frontend (en otra terminal)

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

Abre <http://localhost:5173>. Vite envía las llamadas `/api` al backend.
Para probarlo en el celular, entra con la IP de tu computador y el puerto 5173 (ejemplo `http://192.168.1.20:5173`). La cámara para escanear QR exige HTTPS o `localhost`, así que para escanear usa el computador o un túnel HTTPS.

### 3. Pruebas del backend

```bash
cd backend
npm test
```

## Usuarios de prueba

Contraseña de todos: `Univalle2025!`

| Rol | Correo |
|---|---|
| Administrador | `admin@ejemplo.com` |
| Estudiante | `estudiante1@correounivalle.edu.co`, `estudiante2@correounivalle.edu.co` |
| Donante | `donante@ejemplo.com` |
| Aliado (aprobado) | `aliado1@ejemplo.com` (Sazón del Lago), `aliado2@ejemplo.com` (Rincón de Ingeniería) |
| Aliado (pendiente) | `aliado3@ejemplo.com` (Fogón de Salud) |

El seed crea cupos que duran unas horas desde el momento en que lo ejecutas. Si se vencen, vuelve a ejecutar `npm run seed`.

## Recorrido sugerido

1. **Estudiante:** entra como `estudiante1…` → "Reclamar mi plato" → verás el QR y el código de 6 caracteres.
2. **Aliado:** entra como `aliado1@ejemplo.com` (en otra ventana o sesión privada) → "Validar entrega" → escribe el código → "✅ Válido: 1 almuerzo".
3. **Donante:** entra como `donante@ejemplo.com` → registra una donación → el aliado la confirma en "Donaciones" → aparecen los cupos.
4. **Admin:** entra como `admin@ejemplo.com` → estadísticas, límites, aprobar a `aliado3` y exportar CSV.

## Correos y verificación (sin SES)

Los correos no se envían: se imprimen en la consola del backend y se guardan en la tabla `outbox`.
También puedes verlos en <http://localhost:3001/dev/correos>.
Al registrar una cuenta nueva, el código de verificación aparece en la pantalla (solo en modo desarrollo) y en la consola del backend.

## Configuración (variables de entorno del backend)

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3001` | Puerto de la API |
| `DB_PATH` | `backend/data/plato.db` | Archivo SQLite |
| `JWT_SECRET`, `QR_SECRET` | valores de desarrollo | Firma de sesiones y QR. **Obligatorios** si `NODE_ENV=production` |
| `LOG_CORREOS` | `true` | `false` silencia los correos en consola |

## Privacidad y anonimato

- Aliados y donantes nunca ven nombre, correo ni código del estudiante; solo un QR temporal.
- La tabla `entregas` (lo que ve el aliado) guarda el ID de la reserva, nunca el del estudiante.
- Las estadísticas son agregadas. No se puede saber qué estudiante reclamó qué plato.
- La política de privacidad incluida es un **texto de ejemplo**: debe revisarla la oficina jurídica antes de un piloto real.

## Pendiente

Despliegue en AWS (CDK, Cognito, DynamoDB, SES, Amplify), notificaciones push y pruebas automáticas del frontend. Ver `tasks.md`.
