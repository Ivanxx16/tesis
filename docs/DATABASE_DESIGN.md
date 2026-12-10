# Diseño Preliminar de Base de Datos

## 1. Motor y Estrategia de Persistencia

- **Motor:** PostgreSQL.
- **ORM:** Prisma ORM (migraciones versionadas, consultas parametrizadas, tipado estricto en TypeScript).
- **Principio de privacidad:** Ninguna tabla de denuncias almacena datos personales del reportante ni metadatos de red (IP/User-Agent).

---

## 2. Diagrama Entidad-Relación (Preliminar)

```mermaid
erDiagram
    Role ||--o{ RolePermission : "tiene"
    Permission ||--o{ RolePermission : "pertenece"
    Role ||--o{ User : "asigna"

    Category ||--o{ Report : "clasifica"
    Report ||--o{ Evidence : "adjunta"
    Report ||--o{ CaseAssignment : "asigna_a"
    Report ||--o{ CaseAction : "registra"
    Report ||--o{ CaseMessage : "comunica"
    Report ||--o{ CaseReferral : "deriva"
    Report ||--o{ CaseRecusal : "recusa_o_escala"

    User ||--o{ Session : "mantiene"
    User ||--o{ CaseAssignment : "atiende"
    User ||--o{ CaseAction : "ejecuta"
    User ||--o{ CaseMessage : "responde"
    User ||--o{ CaseReferral : "registra"
    User ||--o{ CaseRecusal : "involucrado"
    User ||--o{ AuditLog : "origina"
```

---

## 3. Definición Preliminar de Entidades

### 3.1 Seguridad, Usuarios y RBAC

1. **`users`**
   - `id` (UUID, PK)
   - `email` (VARCHAR, UNIQUE, NOT NULL)
   - `full_name` (VARCHAR, NOT NULL)
   - `password_hash` (VARCHAR, NOT NULL — Argon2id)
   - `role_id` (UUID, FK → `roles.id`)
   - `is_active` (BOOLEAN, default `true`)
   - `created_at`, `updated_at` (TIMESTAMP)

2. **`roles`**
   - `id` (UUID, PK)
   - `code` (VARCHAR, UNIQUE — ej. `DOCENTE_AUTORIZADO`, `DECE`, `AUTORIDAD`, `ADMIN`)
   - `name` (VARCHAR, NOT NULL)
   - `description` (TEXT)

3. **`permissions`**
   - `id` (UUID, PK)
   - `code` (VARCHAR, UNIQUE — ej. `case:read_assigned`, `case:assign`, `admin:users`)
   - `description` (VARCHAR)

4. **`role_permissions`**
   - `role_id` (UUID, FK → `roles.id`)
   - `permission_id` (UUID, FK → `permissions.id`)
   - PK compuesta `(role_id, permission_id)`

5. **`sessions`**
   - `id` (VARCHAR/UUID, PK — identificador de sesión opaco)
   - `user_id` (UUID, FK → `users.id`)
   - `expires_at` (TIMESTAMP, NOT NULL)
   - `revoked_at` (TIMESTAMP, NULL)
   - `created_at` (TIMESTAMP)

### 3.2 Denuncias y Gestión de Casos

6. **`categories`**
   - `id` (UUID, PK)
   - `name` (VARCHAR, UNIQUE, NOT NULL)
   - `description` (TEXT)
   - `is_active` (BOOLEAN, default `true`)
   - `display_order` (INT)

7. **`reports` (Expedientes de denuncia)**
   - `id` (UUID, PK)
   - `tracking_code` (VARCHAR, UNIQUE, NOT NULL — ej. `DEN-2026-8F3K2A`)
   - `secret_hash` (VARCHAR, NOT NULL — hash Argon2id de la credencial privada del reportante)
   - `category_id` (UUID, FK → `categories.id`)
   - `status` (ENUM `ReportStatus`: `RECEIVED`, `IN_REVIEW`, `ASSIGNED`, `IN_FOLLOWUP`, `REFERRED`, `ESCALATED`, `CLOSED`, `ARCHIVED`)
   - `priority` (ENUM `Priority`: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`, default `MEDIUM`)
   - `description` (TEXT, NOT NULL)
   - `incident_date` (DATE / VARCHAR aproximado, NULL)
   - `incident_location` (VARCHAR, NULL)
   - `involved_persons` (TEXT, NULL — descripción estructurada de personas involucradas)
   - `created_at`, `updated_at`, `closed_at` (TIMESTAMP)

8. **`evidences`**
   - `id` (UUID, PK)
   - `report_id` (UUID, FK → `reports.id`)
   - `stored_filename` (VARCHAR, UNIQUE, NOT NULL — nombre UUID en storage privado)
   - `original_filename` (VARCHAR, NOT NULL — sanitizado)
   - `mime_type` (VARCHAR, NOT NULL)
   - `size_bytes` (INT, NOT NULL)
   - `sha256_hash` (VARCHAR, NOT NULL — verificación de integridad)
   - `uploaded_by_reporter` (BOOLEAN, default `true`)
   - `uploaded_by_user_id` (UUID, FK → `users.id`, NULL)
   - `created_at` (TIMESTAMP)

9. **`case_assignments` (Control de acceso por expediente)**
   - `id` (UUID, PK)
   - `report_id` (UUID, FK → `reports.id`)
   - `user_id` (UUID, FK → `users.id`)
   - `assigned_by_id` (UUID, FK → `users.id`, NULL si es triaje inicial automático)
   - `is_active` (BOOLEAN, default `true`)
   - `assigned_at` (TIMESTAMP)
   - `unassigned_at` (TIMESTAMP, NULL)

10. **`case_actions` (Historial inmutable de actuaciones y cambios de estado)**
    - `id` (UUID, PK)
    - `report_id` (UUID, FK → `reports.id`)
    - `actor_user_id` (UUID, FK → `users.id`)
    - `action_type` (ENUM: `STATUS_CHANGE`, `CLASSIFICATION`, `PRIORITY_CHANGE`, `NOTE`, `ASSIGNMENT`, `ESCALATION`, `RECUSAL`)
    - `previous_value` (VARCHAR, NULL)
    - `new_value` (VARCHAR, NULL)
    - `details` (TEXT, NOT NULL)
    - `created_at` (TIMESTAMP)

11. **`case_messages` (Comunicación anónima bidireccional)**
    - `id` (UUID, PK)
    - `report_id` (UUID, FK → `reports.id`)
    - `sender_type` (ENUM: `REPORTER`, `STAFF`)
    - `staff_user_id` (UUID, FK → `users.id`, NULL cuando `sender_type = REPORTER`)
    - `content` (TEXT, NOT NULL)
    - `created_at` (TIMESTAMP)

12. **`case_referrals` (Derivaciones)**
    - `id` (UUID, PK)
    - `report_id` (UUID, FK → `reports.id`)
    - `created_by_id` (UUID, FK → `users.id`)
    - `destination` (VARCHAR, NOT NULL — área interna o entidad externa)
    - `reason` (TEXT, NOT NULL)
    - `referred_at` (TIMESTAMP)

13. **`case_recusals` (Recusación y conflicto de intereses)**
    - `id` (UUID, PK)
    - `report_id` (UUID, FK → `reports.id`)
    - `excluded_user_id` (UUID, FK → `users.id` — usuario apartado del caso)
    - `reported_by_id` (UUID, FK → `users.id` — quien solicita o registra la recusación)
    - `reason` (TEXT, NOT NULL)
    - `escalated_to_user_id` (UUID, FK → `users.id`, NULL)
    - `created_at` (TIMESTAMP)

### 3.3 Auditoría

14. **`audit_logs` (Solo inserción / `append-only`)**
    - `id` (UUID, PK)
    - `actor_type` (ENUM: `USER`, `REPORTER`, `SYSTEM`)
    - `actor_user_id` (UUID, FK → `users.id`, NULL)
    - `action` (VARCHAR, NOT NULL — ej. `AUTH_LOGIN_SUCCESS`, `CASE_VIEWED`, `EVIDENCE_DOWNLOADED`, `CASE_RECUSAL`)
    - `resource_type` (VARCHAR, NOT NULL — ej. `REPORT`, `EVIDENCE`, `USER`)
    - `resource_id` (VARCHAR, NULL)
    - `outcome` (ENUM: `SUCCESS`, `DENIED`, `ERROR`)
    - `metadata` (JSONB, NULL — sin PII del reportante)
    - `created_at` (TIMESTAMP)

---

## 4. Índices y Reglas de Integridad Clave

- Índice único en `reports.tracking_code` para búsqueda rápida del reportante.
- Índices compuestos en `case_assignments(report_id, user_id, is_active)` y `case_recusals(report_id, excluded_user_id)` para acelerar la verificación de acceso por caso en cada petición.
- Índices en `audit_logs(created_at, action)` para consultas de auditoría administrativa.
- **Restricción de borrado:** Ninguna entidad de casos (`reports`, `case_actions`, `case_recusals`, `audit_logs`) debe usar borrado físico (`DELETE`) en flujos normales; se emplea archivado/cierre o desactivación lógica (`is_active = false`).
