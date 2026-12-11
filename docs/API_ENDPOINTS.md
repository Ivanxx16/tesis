# Documentación de Endpoints — API REST

Base URL local: `http://localhost:4000/api`

Todas las respuestas siguen el formato `{ ok: boolean, data?: ..., error?: string, code?: string }`.
Las rutas autenticadas utilizan cookie `HttpOnly` de sesión (`tesis_sid`) y requieren cabecera `X-CSRF-Token` en métodos `POST`, `PUT`, `PATCH`, `DELETE`.

---

## 1. Salud del Sistema
- `GET /api/health` *(Público)*: Verifica estado del servicio y conectividad con PostgreSQL.

## 2. Portal Público (Reportante Anónimo)
- `GET /api/categories/public` *(Público)*: Lista las categorías activas de denuncia.
- `POST /api/public/complaints` *(Público, `multipart/form-data` o JSON, Rate Limited)*: Registra una denuncia anónima (sin cuenta ni IP almacenada) con hasta 5 evidencias opcionales y devuelve `trackingCode` + `privateCredential` (única vez).
- `POST /api/public/tracking/status` *(Público, Rate Limited)*: Valida `(trackingCode, privateCredential)` contra hash Argon2id y devuelve estado, historial de estados y mensajes del caso.
- `POST /api/public/tracking/messages` *(Público, Rate Limited)*: Envía un mensaje anónimo del reportante hacia el expediente tras validar credenciales.

## 3. Autenticación Institucional
- `POST /api/auth/login` *(Público, Rate Limited)*: Autentica correo + contraseña (Argon2id), crea sesión en PostgreSQL y emite cookies de sesión y CSRF.
- `POST /api/auth/logout` *(Autenticado)*: Revoca la sesión actual en PostgreSQL y limpia cookies.
- `GET /api/auth/me` *(Autenticado)*: Devuelve el usuario autenticado, rol y permisos.
- `POST /api/auth/change-password` *(Autenticado)*: Cambia contraseña actual y revoca otras sesiones activas.

## 4. Gestión de Casos (Panel Institucional — RBAC + Autorización por Expediente)
- `GET /api/cases` *(Permiso `case:read`)*: Lista únicamente expedientes asignados, en triaje o escalados autorizados para el usuario, excluyendo casos con recusación.
- `GET /api/cases/:id` *(Permiso `case:read` + acceso al expediente)*: Detalle completo del caso (datos identificables de involucrados solo si posee `case:view_person_pii`). Audita `CASE_VIEWED`.
- `PATCH /api/cases/:id/classification` *(Permiso `case:manage` + acceso al expediente)*: Actualiza categoría y/o prioridad y registra `CaseAction`.
- `PATCH /api/cases/:id/status` *(Permiso `case:manage` + acceso al expediente)*: Cambia estado del caso y registra `CaseStatusHistory`.
- `POST /api/cases/:id/assignments` *(Permiso `case:assign` + acceso al expediente)*: Asigna responsable verificando que no tenga recusación por conflicto de intereses.
- `POST /api/cases/:id/recusals` *(Permiso `case:recuse` + acceso al expediente)*: Registra recusación, revoca asignación del usuario excluido y escala el caso a `ESCALATED`.
- `POST /api/cases/:id/actions` *(Permiso `case:manage` + acceso al expediente)*: Registra actuación o nota interna inmutable.
- `POST /api/cases/:id/referrals` *(Permiso `case:refer` + acceso al expediente)*: Registra derivación interna o externa.
- `POST /api/cases/:id/messages` *(Permiso `case:message` + acceso al expediente)*: Envía mensaje institucional al canal anónimo del reportante.

## 5. Evidencias (Almacenamiento Privado)
- `GET /api/evidences/:id/download` *(Permiso `evidence:read` + acceso al expediente)*: Descarga segura con `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` y registro en auditoría.

## 6. Administración y Auditoría
- `GET /api/users/assignable` *(Permiso `case:assign`)*: Lista personal activo asignable a casos.
- `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id` *(Permiso `admin:users`)*: Gestión de cuentas institucionales.
- `GET /api/roles`, `GET /api/roles/permissions`, `PUT /api/roles/:id/permissions` *(Permiso `admin:roles`)*: Gestión de roles y matriz de permisos.
- `GET /api/categories`, `POST /api/categories`, `PATCH /api/categories/:id` *(Permiso `admin:categories`)*: Configuración de categorías.
- `GET /api/audit` *(Permiso `audit:read`)*: Consulta paginada y filtrada de la bitácora de auditoría.
