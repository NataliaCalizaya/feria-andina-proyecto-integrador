# AGENTS.md · Feria Andina (Instrucciones para agentes de IA)

## Descripción y stack del proyecto
MVP full-stack de gestión de catálogo, stock, pedidos y ventas para la cooperativa artesanal **Feria Andina**, organizado en dos paquetes:
- **Back-end (`api/`)**: Node.js 22, Express 5, TypeScript (`strict: true`) y MySQL 8.4 (`mysql2/promise`, levantado con Docker Compose).
- **Front-end (`web/`)**: React 19, TypeScript (`strict: true`), Redux Toolkit, Vite y CSS Modules (mobile-first).

## Alcance del MVP
- **RF1 / HU01**: Dos roles (`cooperativa` y `comprador`) con login simple.
- **RF2 / HU02**: ABM de productos con control de stock.
- **RF3 / HU03**: Armado y confirmación de pedidos validando stock (`409 Conflict` si supera el stock disponible, con descuento seguro en transacción).
- **RF4 / HU04**: Cambio de estado de pedidos (`recibido` → `preparado` → `entregado`) con aislamiento estricto por cooperativa.
- **RF5 / HU05**: Panel y endpoint de ventas por producto y por mes.
- **Fuera de alcance**: pagos en línea, envíos con seguimiento, notificaciones y app nativa.

## Comandos del proyecto
Verificar siempre los scripts en `api/package.json` y `web/package.json` antes de asumir scripts adicionales (por ejemplo, `lint` solo si está definido):
- Instalar dependencias: `npm --prefix api install` y `npm --prefix web install`
- Levantar base de datos local: `docker compose up -d`
- Verificar tipos y compilar: `npm --prefix api run build` y `npm --prefix web run build`
- Ejecutar pruebas: `npm --prefix api test` y `npm --prefix web test`
- Desarrollo local: `npm --prefix api run dev` y `npm --prefix web run dev`

## Convenciones generales
- **TypeScript estricto** (`strict: true`) en `api/` y `web/`. **Prohibido usar `any`**: preferir tipos explícitos, `unknown` con *narrowing* o genéricos.
- **Dominio en español**: nombrar entidades, rutas, tipos y variables en español (`cooperativaId`, `productos`, `pedidos`, `ventas`).
- **Metodología KISS**: priorizar soluciones simples, código legible, modular y reutilizable, evitando duplicar lógica innecesariamente.
- **Pruebas en `tests/`**: ubicar las pruebas automatizadas en `api/tests/` y `web/tests/`, manteniendo la estructura de carpetas existente.
- **Documentación concisa**: documentar el código de manera breve y mantener actualizados `docs/openapi.yaml` y `README.md` con cada entrega.
- **Commits**: usar **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`) y ramas `feature/<issue>-<nombre>`.
- **Sin secretos en el repositorio**: usar variables de entorno documentadas en `.env.example`.

## No hacer
- No agregar dependencias externas nuevas sin avisar y contar con aprobación explícita.
- No modificar archivos `.env` locales.
- No cambiar la estructura de carpetas sin justificarlo.
- No pushear código al repositorio ni mergear con el pipeline en rojo.
- No realizar cambios destructivos en la base de datos ni en sus migraciones sin autorización.
- No asumir requisitos que no se pidieron ni inventar alcance; ante cualquier duda, consultar.

## Criterios generales
- Antes de modificar código, revisar la estructura y comprender la implementación existente.
- Evitar duplicar lógica y código innecesariamente.
- Priorizar soluciones simples que respeten la arquitectura actual.

## Reglas de Back-end (`api/`)
- **Seguridad SQL**: prohibido concatenar strings en SQL y prohibido usar `SELECT *`. Toda consulta debe usar placeholders `?` y proyectar únicamente columnas explícitas.
- **Integridad referencial**: usar motor `InnoDB` con `FOREIGN KEY` explícitas y esquema versionado en `api/sql/`.
- **Validación y errores**: validar `params`, `query` y `body` antes de consultar la base de datos. Todas las respuestas de error usan el formato uniforme `{ "error": string }`.
- **Control de acceso**: verificar autenticación (`401`) y rol/pertenencia a cooperativa (`403`) en toda operación protegida.
- **Paginación**: los listados paginan con límite acotado (20 registros por defecto) y orden determinista (`ORDER BY id ASC`).
- **Tests (TDD)**: ubicar en `api/tests/` cubriendo reglas de negocio (unitarios) y endpoints con Supertest (`200`/`201`, `400`, `401`/`403`, `404`, `409`).

## Reglas de Front-end (`web/`)
- **Estado global**: usar Redux Toolkit con `createAsyncThunk` tipado (`rejectValue: string`) y estados explícitos `inicial | cargando | listo | error`.
- **Hooks tipados**: consumir el store únicamente mediante `useAppDispatch` y `useAppSelector` desde `web/src/hooks.ts`.
- **Estilos**: usar exclusivamente CSS Modules (`*.module.css`) con enfoque mobile-first (contenido al 100 % del ancho sin desplazamiento horizontal y botones al 100 % del ancho de su contenedor en celular).
- **Accesibilidad**: usar `key` estables basadas en `id`, etiquetas semánticas (`main`, `section`, `article`, `ul`, `role="status"`, `role="alert"`) y formato monetario en pesos argentinos (`Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })`).
- **Tests**: ubicar en `web/tests/` probando componentes con Testing Library consultando por rol (`getByRole`) o texto visible (`getByText`).

## Verificación obligatoria antes de cada commit
1. `npm --prefix api run build` y `npm --prefix api test`
2. `npm --prefix web run build` y `npm --prefix web test`
3. Verificar que `docs/openapi.yaml` y `README.md` reflejen los cambios realizados.
