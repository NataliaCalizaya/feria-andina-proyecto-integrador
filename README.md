# Feria Andina · Proyecto Integrador (MVP)

Aplicación full-stack para gestión de catálogo, stock, pedidos y ventas de la cooperativa artesanal **Feria Andina**.

## Stack
- **Back-end (`api/`)**: Node.js 22, Express 5, TypeScript (`strict: true`), MySQL 8.4 (`mysql2/promise` + Docker Compose), Vitest + Supertest.
- **Front-end (`web/`)**: React 19, TypeScript (`strict: true`), Redux Toolkit, Vite, CSS Modules (mobile-first), Vitest + Testing Library.
- **CI**: GitHub Actions (`.github/workflows/ci.yml`).

## Estructura del repositorio

```text
Feria-Andina-Integrador/
├── .github/workflows/ci.yml     # Pipeline de build y tests para api/ y web/
├── docker-compose.yml           # Servicios Docker: MySQL 8.4 + API (Express) + Web (Nginx)
├── api/                         # API REST Express + MySQL
│   ├── Dockerfile               # Imagen Node 22 para la API
│   ├── sql/
│   │   ├── 01-schema.sql        # Tablas InnoDB del MVP (RF1–RF5)
│   │   ├── 02-seed.sql          # Datos y usuarios demo para desarrollo local
│   │   └── 03-demo.sql          # Productos y pedidos demo para el frontend
│   ├── src/
│   │   ├── app.ts               # Configuración Express (/api/health, /auth, /productos, /pedidos, /ventas)
│   │   ├── db.ts                # Pool de conexiones MySQL (mysql2/promise)
│   │   ├── server.ts            # Arranque HTTP y verificación de conexión MySQL
│   │   ├── auth/                # RF1 · Login, /me, crypto (node:crypto) y middlewares
│   │   ├── productos/           # RF2 · Catálogo y ABM de productos con stock
│   │   ├── pedidos/             # RF3 y RF4 · Pedidos en transacción y cambio de estado
│   │   ├── ventas/              # RF5 · Resumen de ventas por producto y por mes
│   │   └── middlewares/         # Manejo global de errores { error }
│   └── tests/                   # Pruebas unitarias, Supertest y concurrencia
├── web/                         # Front-end React + Redux Toolkit
│   ├── Dockerfile               # Build multi-stage (Vite + Nginx 1.27)
│   ├── nginx.conf               # Proxy /api -> api:3001 y fallback SPA
│   ├── src/
│   │   ├── store.ts             # Store de Redux Toolkit (app + auth + productos + pedidos + ventas)
│   │   ├── hooks.ts             # Hooks tipados (useAppDispatch / useAppSelector)
│   │   ├── features/auth/       # RF1 · authSlice y LoginForm mobile-first
│   │   ├── features/productos/  # RF2 · productosSlice y PanelProductos (cooperativa)
│   │   ├── features/pedidos/    # RF3 y RF4 · pedidosSlice, CatalogoPedido y GestionPedidos
│   │   ├── features/ventas/     # RF5 · ventasSlice y PanelVentas (cooperativa)
│   │   └── App.tsx              # Contenedor principal con vistas por rol
│   └── tests/                   # Pruebas de componentes (Testing Library)
├── docs/
│   ├── plan.md                  # Plan técnico incremental (Iteraciones 0–6)
│   └── openapi.yaml             # Contrato OpenAPI 3.0
├── AGENTS.md                    # Reglas de ingeniería e instrucciones para agentes IA
└── .env.example                 # Variables de entorno requeridas
```

## Requisitos previos
- Node.js **22+**
- npm **10+**
- Docker + Docker Compose (para levantar MySQL 8.4)

## Puesta en marcha desde carpeta limpia

1. Copiar las variables de entorno de ejemplo:
   ```bash
   cp .env.example .env
   ```

2. **Opción recomendada — Levantar todo en Docker** (**MySQL 8.4** + **API** + **Web**):
   ```bash
   docker compose up -d --build --wait
   ```
   - Aplicación web (Nginx): `http://localhost:5173` (configurable con `WEB_PORT` en `.env`).
   - API REST: `http://localhost:3001/api/health` (configurable con `PORT` en `.env`).
   - MySQL 8.4: `localhost:3306` (configurable con `DB_PORT` en `.env`; dentro de la red Docker la API conecta siempre a `mysql:3306`).
   - Para reiniciar la base desde cero (borrando los volúmenes):
     ```bash
     docker compose down -v
     docker compose up -d --build --wait
     ```

3. **Desarrollo local (sin containerizar `api/` ni `web/`)**:
   Si querés levantar solo MySQL en Docker y correr `api/` y `web/` con recarga en vivo:
   ```bash
   docker compose up -d --wait mysql
   ```
   Luego instalá dependencias, compilá y corré tests del **back-end (`api/`)**:
   ```bash
   npm --prefix api install
   npm --prefix api run build
   npm --prefix api test
   npm --prefix api run dev
   ```
   - Salud: `GET http://localhost:3001/api/health`
   - RF1: `POST /api/auth/login` y `GET /api/auth/me`
   - RF2: `GET /api/productos`, `POST /api/productos`, `PATCH /api/productos/:id`, `DELETE /api/productos/:id`
   - RF3 y RF4: `POST /api/pedidos`, `GET /api/pedidos`, `GET /api/pedidos/:id` y `PATCH /api/pedidos/:id/estado`
   - RF5: `GET /api/ventas/resumen` (filtro opcional `?mes=YYYY-MM`)
   - RF4: `GET /api/pedidos` y `PATCH /api/pedidos/:id/estado`
   - Usuarios demo (`api/sql/02-seed.sql`):
     - Cooperativa: `<!-- coop@feriaandina.org -->` / `coop1234`
     - Comprador: `comprador@feriaandina.org` / `compra1234`
       (único comprador demo; todos los pedidos de ejemplo son suyos)

4. Instalar dependencias, compilar y correr tests del **front-end (`web/`)**:
   ```bash
   npm --prefix web install
   npm --prefix web run build
   npm --prefix web test
   npm --prefix web run dev
   ```
   - Aplicación web: `http://localhost:5173` (con proxy `/api` hacia `http://localhost:3001`).
   - Navegación por hash:
     - `#/login`
     - Comprador: `#/comprador`, `#/comprador/pedidos`, `#/comprador/pedidos/:id`
     - Cooperativa: `#/cooperativa`, `#/cooperativa/productos`, `#/cooperativa/pedidos`, `#/cooperativa/pedidos/:id`, `#/cooperativa/ventas`

### Datos demo para el frontend

`api/sql/03-demo.sql` agrega 16 productos y 14 pedidos de ejemplo
(9 entregados, 4 preparados y 1 recibido) para que el catálogo, los pedidos
y el panel de ventas tengan contenido. Los scripts de inicialización solo se
ejecutan cuando el volumen de MySQL está vacío, por lo que para aplicarlos en
una base ya existente hay que recrearla (borra los datos locales):

```bash
docker compose down -v
docker compose up -d --wait
```

Verificación rápida:

```bash
docker compose exec -T mysql sh -c \
  'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" \
  -e "SELECT COUNT(*) AS productos FROM productos; SELECT estado, COUNT(*) AS cantidad FROM pedidos GROUP BY estado;"'
```

Resultado esperado: 20 productos; 9 pedidos `entregado`, 4 `preparado` y 1 `recibido`.

---

# Plan de trabajo · Feria Andina

## Equipo y roles
| Persona | Rol(es) | Herramienta de IA principal |
|---|---|---|
| Sebastián (sebamiranda) | Tech lead · Backend y QA de HU01 y HU02 | Antigravity con gemini y opencode con Deepseek |
| Bruno (brunoarga) | DevOps · Backend y QA de HU03 y HU05 | Antigravity con gemini y opencode con Deepseek  |
| Natalia (NataliaCalizaya) |  Backend y QA de HU04 · Frontend y QA de la tarea 6 | Antigravity con gemini y opencode con Deepseek  |

## Backlog priorizado
| # | Historia (link al issue) | Estimación | Responsable | Sprint | Estado |
|---|---|---|---|---|---|
| 1 | [HU01 Iniciar sesión con rol](https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/1) | M | _Completar_ | 1 | En verificación |
| 2 | [HU02 Gestionar productos y stock](https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/2) | M | Sebastián | 1 | En revisión |
| 3 | [HU03 Armar y confirmar pedido](https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/3) | M | _Completar_ | 1 | En verificación |
| 4 | [HU04 Cambiar estado del pedido](https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/4) | S | _Completar_ | 2 | En verificación |
| 5 | [HU05 Consultar panel de ventas](https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/5) | L | _Completar_ | 2 | En verificación |
| 6 | [Mejoras UI/UX](https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/13) | M | Bruno | 2 | En revisión |

## Sprints
- **Sprint 1** (del … al …): HU01, HU02 y HU03. Objetivo: un comprador inicia sesión y confirma un pedido con stock validado.
- **Sprint 2** (del … al …): HU04 y HU05. Objetivo: la cooperativa gestiona el estado de los pedidos y consulta sus ventas.

## Acuerdos del equipo
- Ramas: `feature/<issue>-<nombre>`
- Commits: Conventional Commits
- Todo PR tiene al menos una revisión de otra persona
- Nadie mergea con el pipeline en rojo
- Reunión de seguimiento: _definir día, hora y duración_

## Riesgos y cómo los manejamos
| Riesgo | Qué hacemos si pasa |
|---|---|
| Una historia se atrasa y bloquea a las que dependen de ella | La dividimos y entregamos primero la parte que desbloquea a las demás |
| El panel de ventas (L) no entra en el Sprint 2 | Entregamos primero las ventas por producto y después el corte por mes |
| Dos pedidos simultáneos superan el stock | Validamos y descontamos en una misma transacción, y agregamos un test de concurrencia |
| Una cooperativa accede a datos de otra | Frenamos el merge, corregimos y agregamos un test que reproduzca el caso |
| La pantalla se ve mal en celular | Lo registramos como issue y no cerramos la historia hasta corregirlo |

## Evaluación de usabilidad
| Historia | Criterio | Cómo se verifica | Resultado |
|---|---|---|---|
| HU01, HU02, HU03 | En celular, el contenido ocupa el 100 % del ancho sin desplazamiento horizontal | Manual en celular | Pendiente |
| HU04 | En celular, se cambia el estado con el contenido al 100 % del ancho, sin desplazamiento horizontal | Manual en celular | Pendiente |
| HU05 | En celular, se consulta el panel con el contenido al 100 % del ancho, sin desplazamiento horizontal | Manual en celular | Pendiente |
| HU01 a HU04 | Los botones ocupan el 100 % del ancho de su contenedor | Manual en celular | Pendiente |
| HU05 | Los controles ocupan el 100 % del ancho de su contenedor | Manual en celular | Pendiente |
| HU01 | El error de login se muestra en el formulario | Testing Library | Cumplido |
| HU02 | Se puede listar, crear, editar y dar de baja sin desplazamiento horizontal | Manual en celular | Pendiente |
| HU02, HU03 | Stock y cantidad abren el teclado numérico | Testing Library (atributo del campo) y manual en celular | Testing Library cumplido (pendiente verificación manual en celular) |
| HU03 | Ante un 409 se avisa que falta stock sin vaciar el pedido | Testing Library | Cumplido |
| HU04 | Se muestra el estado actual y se ofrece solo el siguiente | Testing Library | Cumplido |
| HU05 | Los totales se leen sin zoom, con texto al 100 % del tamaño base o más | Manual en celular | Pendiente |

## Evaluación de mantenibilidad
| Historia | Criterio | Cómo se verifica | Resultado |
|---|---|---|---|
| HU01 a HU05 | Una persona nueva puede seguir el README | Prueba manual: levanta el proyecto solo con el README | Pendiente |
| HU01 | El login está en OpenAPI | Revisión del PR (`docs/openapi.yaml`) | Cumplido |
| HU02 | Los endpoints de productos están en OpenAPI | Revisión del PR (`docs/openapi.yaml`) | Cumplido |
| HU03 | `POST /pedidos` está en OpenAPI | Revisión del PR (`docs/openapi.yaml`) | Cumplido |
| HU04 | El endpoint de estado está en OpenAPI | Revisión del PR (`docs/openapi.yaml`) | Cumplido |
| HU05 | El endpoint del panel está en OpenAPI | Revisión del PR (`docs/openapi.yaml`) | Cumplido |
| HU01 a HU05 | TypeScript sin `any` | CI: chequeo de tipos (`tsc --noEmit`) y regla de lint `@typescript-eslint/no-explicit-any` | En curso (HU01–HU05 verificados con `tsc --noEmit`) |

Una historia se cierra cuando todos sus criterios de usabilidad y mantenibilidad se cumplen.

## Documentación adicional
- Contrato OpenAPI: [docs/openapi.yaml](docs/openapi.yaml)
- Plan técnico por iteraciones: [docs/plan.md](docs/plan.md)
- Bitácora de uso de IA: [docs/bitacora.md](docs/bitacora.md)
- Impacto del uso de IA: [docs/impacto.md](docs/impacto.md)
- Reglas para agentes y equipo: [AGENTS.md](AGENTS.md)
