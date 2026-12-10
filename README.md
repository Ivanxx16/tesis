# Sistema Web de Denuncias y Gestión de Casos

Proyecto académico de tesis: **"Sistema web de denuncias y gestión de casos relacionados con abuso y acoso en una institución educativa"**.

## Estructura del Repositorio

- `frontend/`: Aplicación SPA con Vite, React, TypeScript, CSS3 tradicional, CSS Modules y React Router DOM.
- `backend/`: API REST modular con Node.js, Express, TypeScript, Zod, Helmet, CORS y Prisma ORM.
- `docs/`: Documentación de arquitectura, requisitos, base de datos, seguridad y plan de desarrollo.
- `storage/evidences/`: Almacenamiento privado de evidencias (separado del directorio público del frontend).
- `docker-compose.yml`: Servicio local de PostgreSQL.

## Requisitos Previos

- Node.js >= 20
- npm >= 10
- Docker y Docker Compose

## Puesta en Marcha Local

### 1. Iniciar PostgreSQL con Docker
```bash
cp .env.example .env
docker compose up -d
```

### 2. Configurar e iniciar el Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npm run dev
```
El backend quedará disponible en `http://localhost:4000` (ruta de salud: `GET /api/health`).

### 3. Configurar e iniciar el Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
El frontend quedará disponible en `http://localhost:5173`.
