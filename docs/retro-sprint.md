# Retro · Sprint del proyecto integrador

Fecha: 2026-12-13 · Formato: Empezar · Dejar · Seguir

## Empezar
- Revisar y aprobar PRs que ya tienen el CI en verde dentro de un plazo acordado, avisando por el canal del equipo cuando quedan listos.
- Ejecutar la verificación manual en celular (`360px`) y actualizar la tabla de usabilidad del `README.md` antes de dar por cerrada cada historia.
- Documentar en `README.md` cualquier ajuste de entorno local apenas se detecta (como conexión a MySQL 8.4 en Docker o versión de Node para tests).

## Dejar
- Dejar conflictos o estados desactualizados en `README.md` (como marcadores de merge o historias en «En verificación» cuando el issue ya fue cerrado).
- Posponer la verificación manual en celular para el cierre del sprint (varios criterios de usabilidad quedaron en «Pendiente»).
- Abrir cambios sin probar previamente el arranque limpio siguiendo paso a paso el `README.md`.

## Seguir
- Definir y actualizar `docs/openapi.yaml` antes de integrar cambios entre front-end y back-end.
- Mantener el pipeline de CI (`.github/workflows/ci.yml`) corriendo `tsc --noEmit` y tests de `api/` y `web/` en cada PR, bloqueando merges en rojo.
- Trabajar en ramas chicas por historia/mejora (`feature/<issue>-...`) con consultas SQL parametrizadas y pruebas de aislamiento por cooperativa.

## Acuerdos de acción
| Acuerdo | Responsable | Se revisa |
|---|---|---|
| Revisar cada PR en verde en un máximo de 24 horas hábiles tras el aviso en el canal del equipo | Todo el equipo (seguimiento: Tech Lead) | Próxima reunión de seguimiento |
| Verificar la vista móvil (`360px`) y actualizar la tabla de evaluación en `README.md` dentro del mismo PR de cada HU | Responsable de QA de cada historia | En cada PR antes del merge |
| Mantener el `README.md` y `.env.example` sincronizados ante cualquier traba de entorno local | DevOps y Tech Lead | Al inicio del próximo sprint |
