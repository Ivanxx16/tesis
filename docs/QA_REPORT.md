# Informe Técnico de Pruebas y Validación (QA)

## 1. Alcance y Datos Utilizados

- **Herramientas:** Vitest, Supertest, Playwright y TypeScript (`tsc`).
- **Datos:** Exclusivamente datos ficticios generados para pruebas automatizadas. No se utilizaron expedientes reales ni datos personales de estudiantes.
- **Nota de alcance:** La ejecución de pruebas automatizadas verifica los flujos y controles cubiertos, pero **no** permite afirmar que el sistema sea completamente seguro frente a amenazas no cubiertas o errores de configuración en despliegue.

---

## 2. Resumen de Resultados Ejecutados

| Suite / Verificación | Entorno | Resultado | Alcance |
| :--- | :--- | :--- | :--- |
| **Backend `tsc --noEmit` y `tsc`** | `backend/` | **Aprobado** (0 errores) | Compilación estricta de todos los módulos y middlewares |
| **Backend Pruebas Unitarias (`Vitest`)** | `backend/tests/unit/` | **6 / 6 aprobadas** | `crypto.test.ts` (Argon2id, códigos, SHA-256) y `fileValidation.test.ts` (*magic bytes*, EICAR, PE/MZ, scripts, *path traversal*) |
| **Backend Pruebas de Integración y Seguridad (`Vitest + Supertest`)** | `backend/tests/integration/` | **17 / 17 aprobadas** (con *mock* de Prisma) | `api.security.test.ts` (8) y `api.workflows.test.ts` (9) |
| **Frontend `tsc -b --noEmit` y `vite build`** | `frontend/` | **Aprobado** (0 errores) | Compilación TypeScript y empaquetado Vite |
| **Frontend E2E (`Playwright` Chromium)** | `frontend/tests/e2e/` | **4 / 4 aprobadas** (6.1 s) | Navegación, validación de formularios, toggle/protección en seguimiento, diseño responsivo móvil y semántica HTML |

---

## 3. Cobertura de Pruebas Verificada

### Backend y Seguridad (23 pruebas en `Vitest` + `Supertest`)
- **Salud del sistema:** `GET /api/health` responde `200` con base conectada y `503` sin exponer mensajes internos sensibles cuando falla la consulta.
- **Denuncias anónimas y credenciales:** `POST /api/public/complaints` registra denuncia sin cuenta de estudiante y devuelve `trackingCode` + `privateCredential`.
- **Validación y bloqueo de seguimiento:** `POST /api/public/tracking/status` rechaza credenciales incorrectas con error genérico `401` y bloquea con `429` tras 5 intentos fallidos.
- **Autenticación y CSRF:** `POST /api/auth/login` verifica Argon2id y emite cookie `HttpOnly` + cookie CSRF; `POST /api/auth/logout` exige token CSRF válido (`403` si falta).
- **RBAC y separación de privilegios:** Usuario `DOCENTE_AUTORIZADO` rechazado con `403` en `GET /api/users`; rol `ADMIN` rechazado con `403` en `GET /api/cases/:id`.
- **Autorización por expediente y conflictos de interés:** Usuario no asignado y usuario recusado reciben `403` al consultar un expediente; asignar a un usuario recusado devuelve `409 Conflict`.
- **Historial, mensajería, archivos y auditoría:** Cambio de estado registra `CaseStatusHistory` y `AuditLog`; mensajería anónima verificada; descarga directa de evidencia sin sesión devuelve `401`; subida de ejecutable `MZ` disfrazado como `.pdf` rechazada con `400`.

### Frontend (4 pruebas E2E en `Playwright`)
- Navegación entre `/`, `/denunciar` y `/seguimiento` verificando etiquetas semánticas (`header`, `main`, `footer`, `h1`).
- Validación de campos obligatorios (`role="alert"`) y vista previa de envío en `/denunciar`.
- Validación de seguimiento, alternancia de visibilidad de credencial y verificación de que no se exponen expedientes sin validación en backend.
- Diseño responsivo en viewport móvil (`375×812`) sin desbordamiento horizontal y apertura del menú móvil.

---

## 4. Errores/Advertencias Detectados y Correcciones Aplicadas

1. **Advertencia de exportación en `express-rate-limit`:**
   - *Hallazgo:* `Vitest` reportó `WRN_ERL_DEPRECATED_DEFAULT_EXPORT` al importar `rateLimit` por defecto.
   - *Corrección:* Se actualizó [rateLimiter.ts](file:///c:/Users/ASUS/Desktop/Tesis/backend/src/middlewares/rateLimiter.ts) a importación nombrada `import { rateLimit } from 'express-rate-limit'`, eliminando la advertencia.
2. **Selectores ambiguos en pruebas E2E de Playwright:**
   - *Hallazgo:* `getByRole('link', ...)` coincidía tanto con la barra de navegación superior como con el pie de página en modo estricto.
   - *Corrección:* Se acotaron los selectores al landmark `<nav aria-label="Navegación principal">` en [public-portal.spec.ts](file:///c:/Users/ASUS/Desktop/Tesis/frontend/tests/e2e/public-portal.spec.ts).

---

## 5. Limitaciones Pendientes

1. **Pruebas contra PostgreSQL real:** Las pruebas de integración del backend utilizaron *mocks* de Prisma porque Docker Desktop / PostgreSQL no estaban en ejecución en el entorno local. Pendiente ejecutar `prisma migrate deploy`, `prisma:seed` y pruebas contra PostgreSQL real.
2. **Integración Frontend ↔ Backend en vistas privadas:** El frontend cuenta actualmente con el portal público, formulario de denuncia (vista previa) y seguimiento (con bloqueo de datos hasta conectar backend). Falta implementar e integrar las pantallas de Login Institucional, Panel de Casos y Administración.
3. **Motor antimalware externo:** `scanBufferForMalware` valida firmas de prueba (EICAR), ejecutables PE/MZ y scripts embebidos; en producción debe conectarse a un servicio dedicado (ej. ClamAV).
4. **Alcance de seguridad:** Las pruebas automatizadas no sustituyen una auditoría de seguridad manual (*pentesting*), revisión de configuración de despliegue HTTPS ni validación institucional de flujos y políticas de retención.
