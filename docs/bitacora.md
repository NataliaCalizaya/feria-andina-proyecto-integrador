# Bitácora de uso de IA

Registro de las tareas asistidas por IA en el proyecto Feria Andina.

## 2026-11-12 · Transición de estados del pedido (#12)

- **Quién:** Equipo Feria Andina
- **Herramienta:** OpenCode
- **Prompt (resumido o link a la skill):** Implementar el cambio de estado de un pedido (`PATCH /api/pedidos/:id/estado`) con transición estricta `recibido → preparado → entregado`, aislamiento por cooperativa y tests con Supertest.
- **Qué propuso la IA:** Un endpoint que valida el estado destino, rechaza transiciones inválidas con `409`, controla que la cooperativa solo modifique sus pedidos (`403`) y devuelve `404` si el pedido no existe; además, tests de flujo válido, transición inválida, aislamiento y persistencia del nuevo estado.
- **Decisión:** 🟡 ajustado
- **Por qué:** Se mantuvo la propuesta de máquina de estados y tests, pero se ajustó al formato uniforme de errores `{ error: string }` del proyecto y se explicitó la validación de pertenencia a la cooperativa antes de modificar.
- **Cómo lo verificamos:** Tests con Supertest (`200`, `400`, `403`, `404`, `409`), revisión cruzada del PR y prueba manual del flujo completo desde el panel de la cooperativa.

## 2026-12-08 · Datos demo para el frontend

- **Quién:** Equipo Feria Andina
- **Herramienta:** OpenCode
- **Prompt (resumido o link a la skill):** Estudiar cómo cargar datos en la base MySQL de Docker para que el catálogo, los pedidos y el panel de ventas del frontend tengan contenido representativo.
- **Qué propuso la IA:** Un script `api/sql/03-demo.sql` idempotente con productos y pedidos de ejemplo distribuidos en varios meses, montado en `docker-entrypoint-initdb.d`, y un flujo de reset con `docker compose down -v && docker compose up -d --wait` documentado en el README.
- **Decisión:** 🟡 ajustado
- **Por qué:** Se descartó aplicar el SQL manualmente sobre el volumen existente porque los compañeros ya tenían la base levantada; el reset es más simple y determinista. Se limitó el dataset a un único comprador demo, según lo acordado.
- **Cómo lo verificamos:** Reset del volumen, consultas de conteo (20 productos; 9 `entregado`, 4 `preparado`, 1 `recibido`), prueba manual de catálogo, pedidos y filtro de ventas por mes, y ejecución de los tests de `api/` y `web/`.
