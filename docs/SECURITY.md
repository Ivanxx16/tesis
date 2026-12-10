# Estrategia de Seguridad y Privacidad

## 1. Principios Rectores

1. **Privacidad por diseño (Privacy by Design):** Proteger el anonimato del reportante desde la captura hasta el almacenamiento.
2. **Mínimo privilegio (Least Privilege / Need-to-Know):** Ningún usuario interno tiene acceso automático a todas las denuncias; el acceso se otorga por rol, asignación explícita y ausencia de conflicto de intereses.
3. **Defensa en profundidad:** Múltiples capas independientes de control (red/HTTP, validación de esquemas, autenticación, autorización por recurso, almacenamiento aislado y auditoría).
4. **Inmutabilidad de trazabilidad:** Las actuaciones sobre casos y los registros de auditoría no pueden editarse ni eliminarse desde la aplicación.

---

## 2. Protección del Anonimato del Reportante

- **Cero recopilación de identidad:** El formulario público no solicita nombre, correo, teléfono ni documento de identidad del reportante.
- **Desacoplamiento de metadatos de red:** El backend **no** guardará la dirección IP, geolocalización ni `User-Agent` en la tabla `reports`, `case_messages` ni `audit_logs` para eventos del reportante.
- **Credencial privada de seguimiento:**
  - Se genera un `tracking_code` (ej. `DEN-YYYY-XXXXXX`) y una credencial secreta aleatoria con entropía criptográfica (`crypto.randomBytes`).
  - La credencial secreta se muestra **una sola vez** al finalizar el envío y se almacena únicamente como hash **Argon2id** (`secret_hash`).
- **Prevención de enumeración:** La consulta de estado exige el par `(tracking_code, secret)` y devuelve un error genérico (`"Código o credencial inválidos"`) ante cualquier fallo, sin distinguir si el código existe o no.

---

## 3. Autenticación, Sesiones y Contraseñas

- **Hashing de contraseñas (Argon2id):**
  - Parámetros recomendados por OWASP (memoria ≥ 19–64 MiB, iteraciones ≥ 2–3, paralelismo = 1) mediante la librería `argon2`.
- **Sesiones seguras en servidor:**
  - Al iniciar sesión, se crea un registro en la tabla `sessions` con identificador opaco aleatorio (`>= 128 bits` de entropía).
  - La cookie de sesión se configura con:
    - `HttpOnly: true` (inaccesible desde JavaScript/XSS).
    - `SameSite: 'lax'` (protección contra CSRF en peticiones cross-site).
    - `Secure: true` en producción (HTTPS obligatorio).
    - `Path: '/'`.
  - **Expiración e inactividad:** Expiración absoluta (ej. 8 horas) y por inactividad (ej. 30–60 minutos configurables).
  - **Revocación inmediata:** El cierre de sesión, la desactivación de usuario o el cambio de contraseña/rol revocan las sesiones activas en PostgreSQL de forma instantánea.
- **Protección CSRF:** Combinación de `SameSite=Lax` + validación de cabecera `Origin`/`Referer` o token CSRF para mutaciones autenticadas.

---

## 4. Control de Acceso (RBAC + Autorización por Caso + Recusación)

La autorización se evalúa en **dos niveles** en el backend:

1. **Nivel 1 — RBAC (Permiso de rol):** El middleware `authorize(permission)` verifica si el rol del usuario posee el permiso requerido (ej. `case:read`, `admin:users`).
2. **Nivel 2 — Autorización por expediente (ABAC / Need-to-Know):** En el servicio `cases`, antes de devolver o modificar un expediente, se verifica:
   - Que el usuario **no** tenga un registro en `case_recusals` (`excluded_user_id = user.id`) para ese `report_id`.
   - Que el usuario tenga una asignación activa en `case_assignments`, **o** pertenezca al grupo autorizado para la etapa actual (ej. triaje inicial DECE o caso escalado a Autoridad institucional).
   - El rol `Administrador del sistema` queda excluido por defecto de la lectura de expedientes y descarga de evidencias.

---

## 5. Validación de Entradas y Endurecimiento HTTP

- **Validación estricta con Zod:** Todo `body`, `params` y `query` se valida con esquemas Zod antes de ejecutar lógica de negocio. Se rechazan campos desconocidos (`strict()` / stripping).
- **Prevención de SQL Injection:** Prisma ORM utiliza consultas parametrizadas de forma nativa; se prohíbe concatenar SQL crudo con entradas de usuario.
- **Prevención de XSS:** React escapa el contenido renderizado por defecto; se prohíbe `dangerouslySetInnerHTML`. En el backend se sanitizan textos y nombres de archivo.
- **Helmet:** Configuración de cabeceras de seguridad HTTP (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`).
- **CORS restrictivo:** Solo se permite el origen explícito del frontend configurado en variables de entorno (`FRONTEND_ORIGIN`), con `credentials: true`.
- **Limitación de solicitudes (Rate Limiting):**
  - Login (`/api/auth/login`): límite estricto (ej. 5 intentos por ventana de 15 min) para mitigar fuerza bruta.
  - Consulta anónima (`/api/public/reports/track`): límite estricto para evitar adivinación de códigos/credenciales.
  - Envío de denuncias (`/api/public/reports`): límite moderado para mitigar spam sin bloquear redes compartidas institucionales (punto a calibrar según red del campus).

---

## 6. Protección de Archivos y Evidencias

- **Aislamiento físico:** Las evidencias se guardan en `storage/evidences/`, completamente fuera de `frontend/public/` y sin ruta estática pública en Express.
- **Lista blanca de tipos y firma binaria:**
  - Solo se permiten formatos seguros definidos (ej. `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; opcionalmente audio MP3/WAV si se aprueba).
  - Se valida el **tipo real mediante magic bytes** (no solo la extensión ni el `Content-Type` declarado por el cliente).
- **Límites:** Tamaño máximo por archivo (ej. 10 MB) y cantidad máxima de archivos por denuncia (ej. 5).
- **Renombramiento y hash:** Cada archivo se guarda con nombre UUID sin extensión ejecutable y se calcula su hash `SHA-256` al guardarlo para verificar integridad futura.
- **Metadatos EXIF:** Se recomienda eliminar metadatos EXIF de imágenes (que pueden contener ubicación GPS o modelo de dispositivo del estudiante) antes de persistirlas.
- **Descarga segura:** Endpoint autenticado/autorizado que verifica acceso al caso, registra auditoría y responde con:
  - `Content-Disposition: attachment; filename="evidencia-sanitizada.ext"`
  - `X-Content-Type-Options: nosniff`

---

## 7. Auditoría de Operaciones Sensibles

Cada evento crítico se registra de forma asíncrona o transaccional en `audit_logs` (solo inserción):
- `AUTH_LOGIN_SUCCESS`, `AUTH_LOGIN_FAILED`, `AUTH_LOGOUT`
- `REPORT_SUBMITTED` (sin datos de identidad del reportante)
- `CASE_VIEWED`, `CASE_ASSIGNED`, `CASE_STATUS_CHANGED`, `CASE_CLASSIFIED`
- `CASE_REFERRED`, `CASE_RECUSAL_CREATED`, `CASE_ESCALATED`
- `EVIDENCE_UPLOADED`, `EVIDENCE_DOWNLOADED`
- `ADMIN_USER_CREATED`, `ADMIN_ROLE_UPDATED`, `ADMIN_CATEGORY_UPDATED`
