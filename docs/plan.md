# Plan de Sprint · MVP Feria Andina

Plan incremental basado en TDD para implementar el MVP de **Feria Andina** respetando `AGENTS.md` y el alcance acordado.

## Alcance del MVP
- **RF1**: Dos roles (`cooperativa` y `comprador`) con login simple.
- **RF2**: ABM de productos con control de stock.
- **RF3**: Armado y confirmación de pedidos por el comprador, validando stock (`409 Conflict` si supera stock disponible) y descontando stock de forma segura en transacción.
- **RF4**: Gestión de estado de pedidos por la cooperativa (`recibido` → `preparado` → `entregado`) con aislamiento estricto por cooperativa (`403` ante accesos cruzados).
- **RF5**: Panel y endpoint de ventas por producto y por mes (pedidos `entregado`).
- **Fuera de alcance**: pagos en línea, envíos con seguimiento, notificaciones y app nativa.

---

## Iteraciones del Sprint

### Iteración 0 · Esqueleto base *(Completada)*
- Estructura limpia de `api/` (Express + TypeScript `strict` + MySQL 8 en Docker con `mysql2/promise` + Vitest/Supertest) y `web/` (React + TypeScript + Redux Toolkit + CSS Modules + Testing Library).
- Esquema inicial y seed de MySQL en `api/sql/` montados en `docker-compose.yml`.
- Endpoint `/api/health`, middleware global de errores `{ error: string }`, `AGENTS.md`, `docs/openapi.yaml` base y CI en `.github/workflows/ci.yml`.
- **Criterio de cierre**: `build` y `test` en verde en `api/` y `web/`.

### Iteración 1 · RF1: Autenticación simple y roles (`feat/rf1-auth-roles`) *(Completada)*
- Tablas MySQL `cooperativas` y `usuarios` (contraseñas hasheadas con `node:crypto`).
- Endpoints `POST /api/auth/login` y `GET /api/auth/me` + middlewares de autenticación (`401`) y autorización por rol (`403`).
- Slice `authSlice` y pantalla de login mobile-first en `web/`.
- **Tests requeridos**: unitarios de hash/token + Supertest (`200`, `400`, `401`, `403`) + Testing Library en login.

### Iteración 2 · RF2: ABM de productos con stock (`feat/rf2-abm-productos`)
- Endpoints `GET /api/productos` (paginado de a 20, `ORDER BY id ASC`, solo columnas públicas), `POST /api/productos`, `PATCH /api/productos/:id` y `DELETE /api/productos/:id` (solo `cooperativa`, restringido a su `cooperativaId`).
- Validaciones de `precio >= 0`, `stock >= 0` y SQL parametrizado sin `SELECT *`.
- Catálogo y panel ABM en `web/` con Redux Toolkit y CSS Modules.
- **Tests requeridos**: unitarios de validación + Supertest (`200`/`201`, `400`, `403`, `404`) + Testing Library (incluyendo estado «Sin stock»).

### Iteración 3 · RF3: Armado y confirmación de pedidos (`feat/rf3-pedidos-stock`) *(Completada)*
- Tablas `pedidos` y `pedido_items` con integridad referencial (`InnoDB` + `FOREIGN KEY`) y snapshot de `precio_unitario`.
- Endpoints `POST /api/pedidos` (rol `comprador`) y `GET /api/pedidos/:id`.
- Transacción atómica para validar y descontar stock: devuelve `409 Conflict` con rollback completo si algún ítem supera el stock disponible.
- Carrito y confirmación de pedido en `web/` con manejo visible de errores (`role="alert"`).
- **Tests requeridos**: unitarios de totales/validación + Supertest (`201`, `400`, `404`, `409` verificando rollback de stock) + Testing Library de carrito/confirmación.

### Iteración 4 · RF4: Cambio de estado y aislamiento (`feat/rf4-estados-pedidos`)
- Endpoints `GET /api/pedidos` (aislado por cooperativa o comprador) y `PATCH /api/pedidos/:id/estado` (solo `cooperativa`).
- Máquina de estados estricta: `recibido` → `preparado` → `entregado` (cualquier otra transición responde `409 Conflict`; acceso de otra cooperativa responde `403 Forbidden`).
- Vista de gestión de pedidos para cooperativa en `web/`.
- **Tests requeridos**: unitarios de transiciones de estado + Supertest de flujo válido, transición inválida (`409`) y aislamiento multi-cooperativa (`403`).

### Iteración 5 · RF5: Panel de ventas por producto y por mes (`feat/rf5-panel-ventas`) *(Completada)*
- Endpoint `GET /api/ventas/resumen` (solo `cooperativa`, filtro opcional `?mes=YYYY-MM`) agregando unidades y monto total por producto y mes únicamente sobre pedidos `entregado`.
- Panel de ventas mobile-first en `web/`.
- **Tests requeridos**: unitarios de validación de mes + Supertest verificando exclusión de pedidos no entregados y aislamiento por cooperativa + Testing Library del panel.

### Iteración 6 · Cierre del MVP (`chore/cierre-mvp`)
- Completar `docs/openapi.yaml` con todos los endpoints implementados.
- Verificar `README.md` desde carpeta limpia, revisar CI en verde y confirmar que no existan secretos ni `any` en el repositorio.
