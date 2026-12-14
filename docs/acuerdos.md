# Acuerdos de trabajo remoto · Feria Andina

## Horario de superposición
- **Lunes a viernes de 19:00 a 21:00 (ARG)** para destrabar bloqueos, hacer pair programming rápido y revisar PRs en conjunto.

## Qué va por cada canal
- **GitHub Issues y Pull Requests:** alcance de cada historia, cambios de contrato (`docs/openapi.yaml`), comentarios de code review y decisiones técnicas que deban quedar trazables.
- **Chat del equipo (mensajería diaria):** avisos de PR listo para revisar, pedidos de ayuda ante bloqueos locales y coordinación de horarios.
- **Reunión sincrónica de seguimiento:** estado del tablero, riesgos y cierre de sprint.

## Tiempo máximo de review
- **Hasta 24 horas hábiles** desde que el PR tiene el CI en verde y se avisa en el canal del equipo.
- Si un PR bloquea otra historia, se prioriza en el horario de superposición del mismo día.

## Definición de terminado (Definition of Done)
Una historia o mejora se considera terminada cuando cumple todo lo siguiente:
1. `npm --prefix api run build`, `npm --prefix api test`, `npm --prefix web run build` y `npm --prefix web test` pasan sin errores (TypeScript sin `any`).
2. `docs/openapi.yaml` y `README.md` reflejan los cambios realizados (sin marcadores de conflicto ni estados desactualizados).
3. Verificación manual en vista móvil (`360px`) sin desplazamiento horizontal cuando hay cambios de interfaz.
4. Pipeline de CI en verde en el PR y al menos **1 aprobación** de otra persona del equipo.

## Qué cambió después de la retro
- Se fijó el plazo máximo de **24 horas hábiles** para revisar PRs (antes quedaban sin fecha explícita).
- Se incorporó como paso obligatorio previo al merge actualizar la tabla de usabilidad y estado del `README.md`.
- Se acordó documentar de inmediato cualquier ajuste necesario para correr el proyecto en local (Docker / MySQL 8.4 / Node).
