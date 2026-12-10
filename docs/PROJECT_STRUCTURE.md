# Estructura de Carpetas Propuesta

Este documento define la organización de directorios del proyecto, manteniendo una separación física y lógica estricta entre el Frontend, el Backend y el almacenamiento privado de evidencias.

```text
tesis-denuncias/
├── .github/
│   └── workflows/               # Pipelines CI (lint, tests unitarios/integración/E2E)
├── docs/                        # Documentación técnica y académica (opcional o enlaces a raíz)
├── frontend/                    # Aplicación SPA (Vite + React + TypeScript)
│   ├── public/                  # Recursos estáticos públicos (favicon, robots.txt)
│   ├── src/
│   │   ├── app/                 # Configuración de App, Router y Providers (Auth, Toast)
│   │   ├── assets/              # Imágenes/iconos estáticos compilados por Vite
│   │   ├── components/          # Componentes UI reutilizables (Button, Input, Modal, Table, Badge)
│   │   │   └── *.module.css     # CSS Modules por componente
│   │   ├── features/            # Módulos funcionales por entorno
│   │   │   ├── public-portal/   # Inicio, info, formulario de denuncia, consulta y seguimiento
│   │   │   ├── auth/            # Inicio de sesión institucional
│   │   │   ├── institutional/   # Dashboard, bandeja, expediente, asignaciones, derivaciones, recusación
│   │   │   └── admin/           # Usuarios, roles, categorías, auditoría, estadísticas agregadas
│   │   ├── layouts/             # Layouts por entorno (PublicLayout, PanelLayout)
│   │   ├── services/            # Cliente HTTP (fetch wrapper) y llamadas tipadas a la API REST
│   │   ├── styles/              # CSS3 global: reset, variables.css (paleta, tipografía), layout base
│   │   ├── types/               # Interfaces y tipos TypeScript compartidos en frontend
│   │   ├── utils/               # Utilidades de formato, fechas y validación auxiliar
│   │   └── main.tsx             # Punto de entrada de React
│   ├── tests/                   # Pruebas unitarias de componentes (Vitest) y E2E (Playwright)
│   ├── index.html               # HTML5 semántico base
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/                     # API REST Modular (Node.js + Express + TypeScript)
│   ├── prisma/
│   │   ├── schema.prisma        # Definición de modelos PostgreSQL
│   │   ├── migrations/          # Migraciones SQL versionadas por Prisma
│   │   └── seed.ts              # Datos iniciales (roles, permisos base, categorías preliminares)
│   ├── src/
│   │   ├── config/              # Variables de entorno validadas (Zod), configuración CORS/Sesión
│   │   ├── db/                  # Instancia única de PrismaClient
│   │   ├── middlewares/         # errorHandler, authenticate, authorize (RBAC), rateLimiter, validate
│   │   ├── modules/             # Arquitectura modular por dominio
│   │   │   ├── auth/            # routes, controller, service, repository, schema.ts
│   │   │   ├── public-reports/  # routes, controller, service, repository, schema.ts
│   │   │   ├── cases/           # routes, controller, service, repository, schema.ts
│   │   │   ├── evidences/       # routes, controller, service, repository, storage.ts, schema.ts
│   │   │   ├── admin/           # routes, controller, service, repository, schema.ts
│   │   │   └── audit/           # service, repository (transversal)
│   │   ├── utils/               # Crypto (Argon2id, tokens), sanitización, logger seguro
│   │   ├── app.ts               # Configuración de Express (middlewares + montaje de rutas)
│   │   └── server.ts            # Arranque del servidor HTTP y cierre elegante
│   ├── tests/
│   │   ├── unit/                # Pruebas unitarias de servicios y utilidades (Vitest)
│   │   └── integration/         # Pruebas HTTP de endpoints (Vitest + Supertest)
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── storage/                     # Directorio PRIVADO para evidencias (fuera de frontend/public y backend/src)
│   └── evidences/               # Archivos renombrados por UUID (ignorado en Git)
│
├── docker-compose.yml           # Orquestación local: PostgreSQL, Backend, Frontend
├── .env.example                 # Plantilla de variables de entorno (sin secretos reales)
├── .gitignore                   # Exclusión de node_modules, .env, dist, storage/evidences/*
└── README.md                    # Guía de instalación, ejecución y pruebas
```

## Reglas de Organización y Dependencias

1. **Separación Frontend / Backend:** `frontend/` y `backend/` tienen sus propios `package.json`, `tsconfig.json` y ciclos de compilación independientes.
2. **Almacenamiento aislado:** `storage/evidences/` nunca se expone como carpeta estática en Express ni forma parte del bundle de Vite.
3. **Flujo interno del Backend:**
   - `routes.ts`: Define endpoints, aplica middlewares de autenticación/RBAC/validación y delega al controlador.
   - `controller.ts`: Extrae datos validados de `req`, invoca al servicio y construye la respuesta HTTP (`res.status().json()`).
   - `service.ts`: Contiene las reglas de negocio, verificación de acceso por caso, recusaciones y llamadas al servicio de auditoría.
   - `repository.ts`: Encapsula exclusivamente las consultas a PostgreSQL mediante Prisma.
4. **Estilos en Frontend:** Todo estilo global se limita a variables CSS (`--color-*`, `--space-*`, tipografía) y normalización base en `frontend/src/styles/`. Los componentes y vistas usan exclusivamente `*.module.css`.
