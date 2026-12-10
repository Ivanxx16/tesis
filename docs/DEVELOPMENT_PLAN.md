# Plan de Desarrollo por Fases

Este plan organiza la construcción del sistema de forma incremental, priorizando primero la base arquitectónica y de seguridad antes de implementar los flujos funcionales.

> **Estado actual:** **Fase 1 (Análisis y Planificación)** en curso/finalización. La implementación comenzará en la **Fase 2** únicamente tras la aprobación de esta documentación.

---

## Resumen de Fases

### Fase 1 — Análisis, Arquitectura y Planificación *(Actual)*
- Definición de arquitectura técnica, requisitos, modelo preliminar de base de datos, estrategia de seguridad, estructura de carpetas y plan de trabajo.
- Validación de dudas y decisiones institucionales abiertas.

### Fase 2 — Infraestructura Base, Base de Datos y Esqueletos
- Configuración de repositorio Git, `.gitignore`, `.env.example` y `docker-compose.yml` (PostgreSQL, Backend, Frontend).
- Inicialización del proyecto Backend (`Express + TypeScript + Zod + Helmet + CORS + Prisma`).
- Definición del esquema `prisma/schema.prisma`, primera migración y `seed.ts` (roles, permisos base, categorías iniciales).
- Inicialización del proyecto Frontend (`Vite + React + TypeScript + React Router + CSS Modules` + variables CSS3).
- **Criterio de verificación:** Contenedores levantados, migración aplicada, endpoint `/api/health` operativo y conexión verificada desde el frontend.

### Fase 3 — Seguridad Base, Autenticación y Módulo de Administración
- Implementación de utilidades criptográficas (`Argon2id`, generación de tokens opacos).
- Módulo `auth`: login, logout, sesión actual, middleware `authenticate` y `authorize` (RBAC).
- Servicio transversal `audit` para registro de eventos sensibles.
- Módulo `admin`: gestión de usuarios, roles/permisos, configuración de categorías y consulta de auditoría.
- Vistas Frontend de Login y Administración.
- **Criterio de verificación:** Pruebas unitarias y de integración (Vitest + Supertest) de login, expiración/revocación de sesión, bloqueo RBAC y auditoría.

### Fase 4 — Portal Público y Denuncias Anónimas
- Módulo `public-reports`: registro de denuncia con validación Zod, generación de `tracking_code` + credencial privada (`Argon2id`), consulta de estado y mensajería anónima.
- Módulo `evidences` (carga): validación por magic bytes, límite de tamaño, hash SHA-256, almacenamiento aislado en `storage/evidences/`.
- Vistas Frontend del Portal Público: inicio, información institucional, formulario de denuncia (React Hook Form + Zod), pantalla de entrega de credencial única, consulta y seguimiento anónimo.
- **Criterio de verificación:** Pruebas de integración de envío sin PII, rechazo de archivos inválidos, consulta con credenciales correctas/incorrectas y prueba E2E con Playwright del flujo completo de denuncia.

### Fase 5 — Panel Institucional y Gestión de Casos
- Módulo `cases`: bandeja filtrada por autorización (*Need-to-Know*), detalle de expediente, clasificación, priorización, asignación de responsables, historial inmutable de actuaciones, cambio de estados, derivaciones y comunicación con el reportante.
- Implementación de **recusación y escalamiento por conflicto de intereses** (revocación inmediata de acceso y reasignación/escalamiento).
- Descarga segura y auditada de evidencias (`evidences`).
- Vistas Frontend del Panel Institucional: dashboard, bandeja, vista de expediente con pestañas/secciones (detalles, actuaciones, mensajes, evidencias, derivaciones, recusación).
- **Criterio de verificación:** Pruebas de integración verificando aislamiento entre usuarios internos (un usuario no asignado recibe `403`), flujo de recusación/escalamiento y descarga autorizada de evidencias.

### Fase 6 — Estadísticas Agregadas, Pruebas Integrales y Endurecimiento
- Endpoints y vista de **estadísticas agregadas** (conteos y métricas anonimizadas).
- Revisión integral de seguridad (rate limiting, cabeceras Helmet, sanitización, limpieza de metadatos, accesibilidad y diseño responsivo).
- Suite completa de pruebas: Vitest (unitarias), Supertest (integración API) y Playwright (E2E de los tres entornos).
- Documentación final de despliegue y operación (`README.md`).
- **Criterio de verificación:** Todos los tests automatizados en verde, build de producción limpio (`frontend` y `backend`) y validación en entorno Docker.
