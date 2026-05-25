# Sistema de Gestión de Biblioteca

Backend Express (TypeScript) y frontend Angular (standalone) con interfaces compartidas en `shared/`.

## Requisitos

- Node.js 18+
- npm

## Backend (Express)

Desde la raíz del proyecto:

```bash
npm install
npm run dev
```

El API queda en **http://localhost:3000** (`PORT` configurable por variable de entorno).

Compilar y ejecutar en producción:

```bash
npm run build
npm start
```

## Frontend (Angular)

```bash
cd frontend
npm install
npm start
```

La app se sirve en **http://localhost:4200**. La URL del API se define en `frontend/src/environments/environment.ts` (`apiUrl`).

## CORS

El navegador bloquea peticiones del frontend (`:4200`) al backend (`:3000`) si el servidor no envía cabeceras CORS.

Este proyecto ya habilita CORS en `backend/app.ts` con el paquete `cors`, permitiendo por defecto el origen `http://localhost:4200`.

Para otro puerto u origen (por ejemplo un despliegue):

```bash
# Windows PowerShell
$env:CORS_ORIGIN="http://localhost:4200"; npm run dev

# Linux / macOS
CORS_ORIGIN=http://localhost:4200 npm run dev
```

Si cambias el puerto de Angular (`ng serve --port 4300`), actualiza `CORS_ORIGIN` al mismo origen.

### Comprobar conexión

1. Levanta el backend (`npm run dev` en la raíz).
2. Levanta el frontend (`npm start` en `frontend/`).
3. En la consola del navegador o desde un componente, inyecta `BibliotecaService` y llama a `healthCheck()`; debe responder `{ status: 'ok', servicio: 'biblioteca' }`.

### Errores frecuentes

| Síntoma | Causa | Solución |
|--------|--------|----------|
| `CORS policy` en consola | Backend sin CORS o origen incorrecto | Backend en marcha; `CORS_ORIGIN` = URL exacta del frontend |
| `net::ERR_CONNECTION_REFUSED` | Backend apagado o `apiUrl` errónea | `npm run dev` y revisar `environment.ts` |
| 404 en rutas | Prefijo o puerto distinto | API en raíz (`/libros`, `/miembros`, …) sin `/api` |

## Servicio Angular

`frontend/src/app/services/biblioteca.service.ts` exporta `BibliotecaService` con métodos alineados al CRUD del backend. Las interfaces se importan desde `@shared/interfaces` (alias a `shared/interfaces.ts`).

`app.config.ts` registra `provideHttpClient(withFetch())` para todas las peticiones HTTP.

## Pruebas E2E (Selenium)

Requiere **backend** y **frontend** en ejecución.

```bash
cd e2e
npm install
npm test              # Chrome visible
npm run test:headless # Chrome headless
```

Variables opcionales: `BASE_URL` (default `http://localhost:4200`), `HEADLESS=true`.

| Archivo | Rol |
|---------|-----|
| `e2e/pages/LibroCRUD.page.ts` | POM – Libros |
| `e2e/pages/MiembroCRUD.page.ts` | POM – Miembros |
| `e2e/pages/PrestamoCRUD.page.ts` | POM – Préstamos / devoluciones |
| `e2e/specs/libro-crud.spec.ts` | Libros: crear → editar → eliminar |
| `e2e/specs/miembro-crud.spec.ts` | Miembros: crear → editar → desactivar |
| `e2e/specs/prestamo-crud.spec.ts` | Préstamo activo → devolución |
| `e2e/specs/biblioteca-flujo-completo.spec.ts` | Flujo integrado end-to-end |

## Estructura

```
shared/interfaces.ts          # Tipos compartidos
backend/app.ts                # Rutas Express + CORS
frontend/src/app/
  app.config.ts               # provideHttpClient()
  services/biblioteca.service.ts
e2e/
  pages/LibroCRUD.page.ts
  specs/libro-crud.spec.ts
```
