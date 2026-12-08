# Changelog

## HU04 - Cambiar estado del pedido (#4)

### Agregado
- API: `GET /api/pedidos` con listado paginado (20 por defecto) y aislamiento por rol (cooperativa ve sus pedidos; comprador ve los propios), ordenado por `id ASC`.
- API: `PATCH /api/pedidos/:id/estado` para que la cooperativa avance el estado del pedido con transición estricta `recibido -> preparado -> entregado`.
- Validaciones de dominio/autorización: `400` por parámetros o body inválidos, `401` sin autenticación, `403` por rol o acceso a pedido de otra cooperativa, `404` pedido inexistente, `409` por transición de estado inválida.
- Web: vista de gestión de pedidos para cooperativa con estado actual y acción disponible solo para el siguiente estado.
- Tests: cobertura unitaria/Supertest de transiciones y endpoints de pedidos, y tests de UI (Testing Library) para la gestión de estados.
- Documentación: contrato OpenAPI y README actualizados para HU04.
