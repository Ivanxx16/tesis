# Arquitectura Técnica del Sistema

## 1. Propósito y Alcance Arquitectónico

Este documento define la arquitectura técnica del **Sistema web de denuncias y gestión de casos relacionados con abuso y acoso en una institución educativa**.

El sistema tiene como objetivo:
1. Permitir a estudiantes (o reportantes anónimos) registrar denuncias de abuso, acoso y violencia de forma confidencial, adjuntar evidencias opcionales y dar seguimiento mediante un código de denuncia y una credencial privada.
2. Proveer un panel privado para que personal institucional autorizado gestione los casos asignados con trazabilidad completa.
3. Proveer un módulo administrativo para la gestión de usuarios, roles, categorías, auditoría y estadísticas agregadas.

> **Límite funcional crítico:** El sistema es una herramienta de registro, canalización, gestión y trazabilidad. **No** determina culpabilidad, **no** verifica automáticamente la veracidad de una denuncia y **no** reemplaza los protocolos oficiales de atención institucional o legal.

---

## 2. Estilo Arquitectónico

Se adopta una **arquitectura cliente-servidor desacoplada en capas (Monolito Modular)**, evitando microservicios y frameworks full-stack acoplados (como Next.js), cumpliendo estrictamente con la separación entre Frontend y Backend:

```text
+-------------------------------------------------------------------+
|                        CLIENTE (Navegador)                        |
|  Frontend SPA: Vite + React + TypeScript + CSS Modules            |
|  (Portal Público | Panel Institucional | Administración)          |
+---------------------------------+---------------------------------+
                                  |
                         HTTPS / JSON (REST API)
                         Cookies HttpOnly (Sesión)
                                  |
+---------------------------------v---------------------------------+
|                     BACKEND (Node.js + Express)                   |
|  +-------------------------------------------------------------+  |
|  | Capa HTTP: Helmet, CORS, Rate Limit, Auth/Session, Zod      |  |
|  +------------------------------+------------------------------+  |
|                                 |                                 |
|  +------------------------------v------------------------------+  |
|  | Capa de Controladores (Controllers)                         |  |
|  +------------------------------+------------------------------+  |
|                                 |                                 |
|  +------------------------------v------------------------------+  |
|  | Capa de Servicios (Lógica de negocio, RBAC, Auditoría)      |  |
|  +------------------------------+------------------------------+  |
|                                 |                                 |
|  +------------------------------v------------------------------+  |
|  | Capa de Repositorios (Acceso a datos con Prisma Client)     |  |
|  +---------------+------------------------------+--------------+  |
+------------------|------------------------------|-----------------+
                   |                              |
       TCP / TLS   |                              | Sistema de archivos
                   v                              v (fuera de /public)
+------------------+-----------+   +--------------+-----------------+
|   Base de Datos Relacional   |   | Almacenamiento Privado de      |
|   PostgreSQL (Prisma ORM)    |   | Evidencias (Storage aislado)   |
+------------------------------+   +--------------------------------+
```

### Flujo de comunicación obligatorio
`Frontend (Vite + React) → API REST (Express) → Controladores → Servicios → Repositorios → Prisma ORM → PostgreSQL`

El frontend **nunca** se conecta directamente a PostgreSQL ni accede directamente al sistema de archivos donde residen las evidencias.

---

## 3. Justificación de Decisiones Arquitectónicas y Tecnológicas

| Componente | Tecnología | Justificación Técnica y Académica |
| :--- | :--- | :--- |
| **Arquitectura Backend** | Monolito Modular (Express + TypeScript) | Provee separación clara de responsabilidades por dominio sin la complejidad operativa, latencia de red ni sobrecarga de despliegue de los microservicios. Ideal para un proyecto de tesis mantenible y auditable. |
| **Frontend SPA** | Vite + React + TypeScript | Separación total respecto al backend; compilación rápida con Vite, tipado estricto con TypeScript, ecosistema maduro y control total sobre el ciclo de vida de la interfaz sin acoplamiento SSR. |
| **Estilos** | HTML5 semántico + CSS3 + CSS Modules | Cumple la restricción de no usar frameworks CSS (Tailwind, Bootstrap, MUI). CSS Modules garantiza encapsulamiento local de estilos por componente, cero colisiones de clases y diseño responsivo nativo (Flexbox, Grid, Custom Properties). |
| **Enrutamiento y Formularios** | React Router DOM + React Hook Form + Zod | Enrutamiento declarativo con protección de rutas por rol; validación compartible y tipada con Zod tanto en cliente (UX inmediata) como en servidor (seguridad real). |
| **Iconografía** | Lucide React | Iconos vectoriales ligeros, accesibles y consistentes mediante tree-shaking. |
| **API REST y Validación** | Express + Zod | Express permite un pipeline explícito de middlewares de seguridad; Zod valida esquemas de entrada (body, params, query) rechazando cargas malformadas antes de llegar a la lógica de negocio. |
| **Autenticación** | Sesiones seguras en servidor (cookies `HttpOnly`) + Argon2id | Para un sistema con datos sensibles de menores/estudiantes, las sesiones en servidor permiten revocación inmediata (cierre de sesión, bloqueo de cuenta, cambio de rol), evitando los riesgos de tokens JWT irrevocables almacenados en `localStorage`. Argon2id es el estándar recomendado por OWASP para hashing de contraseñas. |
| **Persistencia** | PostgreSQL + Prisma ORM | PostgreSQL ofrece integridad referencial estricta, transacciones ACID y tipos avanzados (JSONB para metadatos de auditoría si se requiere, enums, índices). Prisma provee consultas parametrizadas (prevención de SQL Injection) y migraciones versionadas. |
| **Almacenamiento de Evidencias** | Almacenamiento privado fuera del webroot | Las evidencias se almacenan fuera de la carpeta pública del frontend y se sirven únicamente mediante endpoints autenticados/autorizados que verifican permisos, evitando exposición por URL directa. |
| **Pruebas y Despliegue** | Vitest + Supertest + Playwright + Docker | Vitest para pruebas unitarias rápidas; Supertest para pruebas de integración HTTP sobre Express; Playwright para pruebas E2E de flujos críticos; Docker para reproducibilidad en desarrollo y evaluación académica. |

---

## 4. Diseño Modular del Backend

El backend se organiza por **módulos de dominio**, donde cada módulo contiene sus rutas, controladores, validadores Zod, servicios y repositorios:

1. **`auth`**: Inicio/cierre de sesión de personal institucional, gestión de sesión actual, cambio de contraseña.
2. **`public-reports`**: Recepción de denuncias anónimas, generación de código de seguimiento y credencial privada, consulta de estado por reportante y mensajería anónima bidireccional.
3. **`cases`**: Bandeja de denuncias filtrada por autorización, visualización de expedientes, clasificación, priorización, asignación, cambio de estado, derivaciones, recusación y escalamiento por conflicto de intereses.
4. **`evidences`**: Carga segura, validación de MIME/tamaño, almacenamiento privado, registro de metadatos/hash y descarga autorizada.
5. **`admin`**: Gestión de usuarios institucionales, roles/permisos, catálogo de categorías de denuncia, consulta de bitácora de auditoría y estadísticas agregadas (anonimizadas).
6. **`audit`** (transversal): Servicio centralizado para registrar eventos sensibles de forma inmutable (solo inserción).

---

## 5. Modelo de Aislamiento de Acceso (Need-to-Know)

Un principio arquitectónico central es que **los usuarios internos no tienen acceso automático a todas las denuncias**:

- **Autorización por capa de servicio:** Toda consulta de expediente verifica en el servicio `cases` si el usuario autenticado cumple al menos una condición:
  - Tiene asignación activa sobre el caso (`case_assignments`).
  - Pertenece a un rol con alcance de supervisión explícito definido para esa etapa/escalamiento (p. ej. Autoridad institucional en casos escalados o Personal DECE en recepción/triaje según configuración).
  - **No** tiene una recusación activa ni conflicto de intereses declarado sobre el caso o sobre las personas involucradas.
- **Separación del Administrador del Sistema:** El rol `Administrador del sistema` gestiona usuarios, roles, categorías y auditoría técnica, pero **no** debe tener acceso automático al contenido sensible ni evidencias de los expedientes de denuncia, salvo que la institución defina lo contrario (punto marcado para validación institucional).

---

## 6. Riesgos Técnicos y Decisiones Pendientes de Validación Institucional

### Riesgos técnicos identificados
1. **Exposición accidental de identidad del reportante:** Metadatos EXIF en imágenes subidas, direcciones IP en logs HTTP o correlación temporal. *Mitigación:* Limpieza de metadatos en evidencias, no almacenar IP/User-Agent del reportante en la denuncia y separar logs técnicos de la base de datos de denuncias.
2. **Pérdida de credencial privada del reportante:** Si el estudiante pierde su código + credencial privada, no existe correo de recuperación (por anonimato). *Mitigación:* UX clara con advertencia explícita, opción de descarga/copia en el momento del envío y flujo institucional presencial/alternativo fuera del sistema.
3. **Almacenamiento de archivos maliciosos:** Subida de ejecutables o scripts disfrazados. *Mitigación:* Validación por firma binaria (magic bytes), lista blanca estricta de formatos, límite de tamaño, renombramiento con UUID y cabeceras `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`.
4. **Conflictos de interés no detectados:** Un docente o autoridad denunciado podría ver su propia denuncia si tiene acceso amplio. *Mitigación:* Restricción estricta por asignación, mecanismo formal de recusación y escalamiento automático/manual a instancia superior.

### Dudas y decisiones que requieren validación institucional
1. **Flujo inicial de recepción (Triaje):** ¿Quién recibe inicialmente toda nueva denuncia antes de ser asignada (solo Personal DECE, o también Autoridad institucional)?
2. **Alcance del Docente autorizado:** ¿En qué casos específicos un docente autorizado puede ver un expediente (solo si es tutor asignado, si fue derivado por el DECE, o únicamente puede registrar/acompañar sin ver el expediente completo)?
3. **Acceso del Administrador del Sistema:** Confirmar que el Administrador **no** podrá leer descripciones ni descargar evidencias de casos (separación de privilegios técnicos vs. confidencialidad clínica/disciplinaria).
4. **Política de retención de datos y evidencias:** ¿Cuánto tiempo deben conservarse los casos cerrados y sus evidencias según la normativa interna o educativa aplicable?
5. **Catálogo inicial de categorías y estados:** Validar los nombres exactos de categorías de abuso/acoso y los estados oficiales del flujo institucional.
6. **Datos de personas involucradas:** ¿Se registrará texto libre para nombres/cursos o se integrará con algún listado institucional? (Por defecto se plantea texto estructurado sin sincronización externa).
