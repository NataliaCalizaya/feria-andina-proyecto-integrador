# Changelog

## Corrección de codificación UTF-8

### Corregido
- Base de datos: `SET NAMES utf8mb4;` al inicio de `01-schema.sql`, `02-seed.sql` y `03-demo.sql` para que los acentos se importen sin doble codificación (`cerámica`, `pompón`, `rústica`, `algodón`, etc.).
- API: el pool de `mysql2` ahora declara `charset: 'utf8mb4'` de forma explícita.
- Datos: recrear el volumen con `docker compose down -v && docker compose up -d --wait` reimporta los scripts corregidos.

## Datos demo para el frontend

### Agregado
- Base de datos: `api/sql/03-demo.sql` con 16 productos adicionales y 14 pedidos de ejemplo (9 `entregado`, 4 `preparado` y 1 `recibido`) repartidos entre septiembre y diciembre de 2026, todos a nombre del comprador demo.
- Docker: montaje de `03-demo.sql` en `docker-entrypoint-initdb.d` para que se aplique automáticamente al inicializar el volumen.
- Documentación: README con la sección «Datos demo para el frontend», el flujo de reset (`docker compose down -v && docker compose up -d --wait`) y una consulta de verificación.
- Documentación: nueva bitácora de uso de IA (`docs/bitacora.md`) y registro de impacto (`docs/impacto.md`).

## HU04 - Cambiar estado del pedido (#4)

### Agregado
- API: `GET /api/pedidos` con listado paginado (20 por defecto) y aislamiento por rol (cooperativa ve sus pedidos; comprador ve los propios), ordenado por `id ASC`.
- API: `PATCH /api/pedidos/:id/estado` para que la cooperativa avance el estado del pedido con transición estricta `recibido -> preparado -> entregado`.
- Validaciones de dominio/autorización: `400` por parámetros o body inválidos, `401` sin autenticación, `403` por rol o acceso a pedido de otra cooperativa, `404` pedido inexistente, `409` por transición de estado inválida.
- Web: vista de gestión de pedidos para cooperativa con estado actual y acción disponible solo para el siguiente estado.
- Tests: cobertura unitaria/Supertest de transiciones y endpoints de pedidos, y tests de UI (Testing Library) para la gestión de estados.
- Documentación: contrato OpenAPI y README actualizados para HU04.
