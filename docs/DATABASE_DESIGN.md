# Diseño de Base de Datos (PostgreSQL + Prisma ORM)

## 1. Principios de Diseño y Reglas Críticas

1. **Anonimato estructural del reportante:** `Complaint` **no** tiene relación obligatoria (ni opcional) con una cuenta de estudiante. No se exige ni almacena identidad ni IP del reportante.
2. **Credencial privada en tabla dedicada (`TrackingCredential`):** El código público de seguimiento (`trackingCode`) y el **hash Argon2id** de la credencial privada (`secretHash`) residen en `TrackingCredential` (relación 1:1 con `Complaint`). Nunca se almacena el secreto en texto plano.
3. **Separación de datos personales de personas involucradas:** `ComplaintPerson` almacena únicamente el rol institucional aproximado y contexto mínimo; los datos personales identificables (cuando existan y sean necesarios) se aíslan en `ComplaintPersonIdentity` (relación 1:0..1), restringida por permisos específicos.
4. **Control de acceso por expediente (Need-to-Know):** Los usuarios internos solo acceden a expedientes mediante `Assignment` activo y ausencia de `CaseRecusal`.
5. **Evidencias privadas:** `Evidence` almacena metadatos, hash `SHA-256` y una clave interna (`storageKey` UUID) apuntando a un almacenamiento fuera del webroot público.
6. **Trazabilidad inmutable:** `CaseStatusHistory`, `CaseAction`, `CaseRecusal`, `CaseReferral` y `AuditLog` siguen un patrón *append-only* (sin borrado físico).
7. **Conservación y retención:** `Institution` y `Complaint` contemplan políticas y fechas de retención (`retentionDays`, `retainUntil`, `archivedAt`, `anonymizedAt`) conforme a la normativa aplicable.

---

## 2. Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
    Institution ||--o{ User : "pertenece"
    Institution ||--o{ ComplaintCategory : "configura"
    Institution ||--o{ Complaint : "recibe"
    Institution ||--o{ AuditLog : "registra"

    Role ||--o{ User : "asigna"
    Role ||--o{ RolePermission : "tiene"
    Permission ||--o{ RolePermission : "pertenece"

    User ||--o{ Session : "mantiene"
    User ||--o{ Assignment : "atiende"
    User ||--o{ CaseAction : "ejecuta"
    User ||--o{ CaseMessage : "responde"
    User ||--o{ CaseStatusHistory : "cambia"
    User ||--o{ CaseRecusal : "recusa_o_escala"
    User ||--o{ CaseReferral : "deriva"
    User ||--o{ AuditLog : "origina"

    ComplaintCategory ||--o{ Complaint : "clasifica"
    Complaint ||--|| TrackingCredential : "protege_acceso"
    Complaint ||--o{ ComplaintPerson : "involucra"
    ComplaintPerson ||--o| ComplaintPersonIdentity : "aisla_pii"
    Complaint ||--o{ Evidence : "adjunta"
    Complaint ||--o{ Assignment : "asigna"
    Complaint ||--o{ CaseAction : "documenta"
    Complaint ||--o{ CaseMessage : "comunica"
    Complaint ||--o{ CaseStatusHistory : "traza_estado"
    Complaint ||--o{ CaseRecusal : "gestiona_conflicto"
    Complaint ||--o{ CaseReferral : "deriva_a"
```

---

## 3. Explicación de Entidades y Tablas Adicionales

### Entidades Base Solicitadas

1. **`Institution` (`institutions`)**: Representa la institución educativa, su estado activo y su política de retención documental (`retentionDays` configurable). Permite aislar datos por institución sin acoplarse a una sola instancia fija.
2. **`User` (`users`)**: Personal institucional interno (Docente autorizado, Personal DECE, Autoridad institucional, Administrador). Almacena `passwordHash` (Argon2id) y estado `isActive`. Nunca representa al reportante anónimo.
3. **`Role` (`roles`)**: Roles institucionales (`DOCENTE_AUTORIZADO`, `DECE`, `AUTORIDAD`, `ADMIN`).
4. **`Permission` (`permissions`)**: Permisos granulares del sistema (ej. `case:read_assigned`, `case:assign`, `case:view_person_pii`, `admin:users`).
5. **`Complaint` (`complaints`)**: Expediente central de la denuncia. Contiene categoría, descripción de hechos, fecha aproximada, lugar, frecuencia, prioridad, estado actual y marcas de retención/cierre (`closedAt`, `archivedAt`, `retainUntil`, `anonymizedAt`).
6. **`ComplaintCategory` (`complaint_categories`)**: Catálogo configurable de categorías de denuncia por institución, con `isActive` para desactivar sin romper integridad histórica.
7. **`ComplaintPerson` (`complaint_persons`)**: Personas mencionadas en el reporte (rol aproximado: estudiante, docente, administrativo, externo; relación con el hecho) sin exigir datos identificativos.
8. **`Evidence` (`evidences`)**: Metadatos de archivos adjuntos (`storageKey` UUID, `originalFilename` sanitizado, `mimeType`, `sizeBytes`, `sha256Hash`). El archivo físico reside en almacenamiento privado separado.
9. **`Assignment` (`assignments`)**: Vínculo explícito entre `Complaint` y `User` que habilita el acceso al expediente (`isActive`, `assignedById`, `assignedAt`, `unassignedAt`).
10. **`CaseAction` (`case_actions`)**: Registro cronológico e inmutable de actuaciones internas, notas de seguimiento y decisiones operativas sobre el caso.
11. **`CaseMessage` (`case_messages`)**: Canal de comunicación bidireccional anónima entre el reportante (`REPORTER`, sin `senderUserId`) y el personal asignado (`STAFF`, con `senderUserId`).
12. **`CaseStatusHistory` (`case_status_histories`)**: Historial inmutable de transiciones de estado (`fromStatus`, `toStatus`, `reason`, `changedById`, `createdAt`).
13. **`AuditLog` (`audit_logs`)**: Bitácora *append-only* de operaciones sensibles (autenticación, lectura de expedientes, descarga de evidencias, cambios de permisos, recusaciones).
14. **`TrackingCredential` (`tracking_credentials`)**: Credencial de acceso del reportante anónimo (`trackingCode` único y `secretHash` Argon2id, más contador de intentos fallidos para mitigación de fuerza bruta).

### Tablas Adicionales Evaluadas como Necesarias

15. **`RolePermission` (`role_permissions`)**: Tabla puente explícita M:N entre `Role` y `Permission` con clave primaria compuesta.
16. **`Session` (`sessions`)**: Almacén de sesiones seguras en servidor (`id` opaco, `userId`, `expiresAt`, `lastActivityAt`, `revokedAt`) para revocación inmediata.
17. **`ComplaintPersonIdentity` (`complaint_person_identities`)**: Tabla separada (1:0..1 con `ComplaintPerson`) que aísla nombres o identificadores sensibles de personas involucradas, accesible únicamente bajo permiso granular y borrable/anonimizable al vencer el plazo de retención sin destruir la estadística del caso.
18. **`CaseRecusal` (`case_recusals`)**: Registro formal de recusación por conflicto de intereses y escalamiento hacia una autoridad superior (`excludedUserId`, `reportedById`, `escalatedToId`, `reason`).
19. **`CaseReferral` (`case_referrals`)**: Registro formal de derivaciones internas o externas (`destination`, `referralType`, `reason`, `createdById`).

---

## 4. Cardinalidades Principales

- `Institution (1) ── (N) User`, `ComplaintCategory`, `Complaint`, `AuditLog`
- `Role (1) ── (N) User`
- `Role (M) ── (N) Permission` mediante `RolePermission`
- `User (1) ── (N) Session`
- `ComplaintCategory (1) ── (N) Complaint`
- `Complaint (1) ── (1) TrackingCredential`
- `Complaint (1) ── (N) ComplaintPerson`
- `ComplaintPerson (1) ── (0..1) ComplaintPersonIdentity`
- `Complaint (1) ── (N) Evidence`, `Assignment`, `CaseAction`, `CaseMessage`, `CaseStatusHistory`, `CaseRecusal`, `CaseReferral`

---

## 5. Estrategia de Índices

- **Búsqueda de seguimiento anónimo:** Índice único en `tracking_credentials(tracking_code)`.
- **Bandeja y filtros institucionales:** Índices en `complaints(institution_id, status, priority, created_at)` y `complaints(category_id)`.
- **Control de acceso por expediente (alta frecuencia):** Índices compuestos en `assignments(complaint_id, user_id, is_active)` y `case_recusals(complaint_id, excluded_user_id)`.
- **Sesiones activas:** Índice en `sessions(user_id, revoked_at, expires_at)`.
- **Auditoría y trazabilidad:** Índices en `audit_logs(institution_id, created_at)`, `audit_logs(action, outcome)`, `case_status_histories(complaint_id, created_at)` y `case_messages(complaint_id, created_at)`.
- **Retención documental:** Índice en `complaints(retain_until, archived_at)`.

---

## 6. Reglas de Integridad y Retención

- **Integridad referencial:** Claves foráneas estrictas (`onDelete: Restrict` por defecto en entidades de casos, auditoría y usuarios para impedir eliminaciones en cascada accidentales). `Cascade` únicamente en `RolePermission` y `TrackingCredential` si se purga un registro bajo proceso formal de retención.
- **Unicidad:** `users.email`, `roles.code`, `permissions.code`, `tracking_credentials.tracking_code`, `evidences.storage_key` y `(institution_id, name)` en `complaint_categories`.
- **Política de retención y borrado:** Los casos cerrados pasan a estado `ARCHIVED` y calculan `retainUntil` según `Institution.retentionDays`. Al cumplirse el plazo, un proceso controlado puede anonimizar `ComplaintPersonIdentity` y purgar archivos físicos en `storage/evidences/` manteniendo métricas agregadas y trazabilidad sin PII.
