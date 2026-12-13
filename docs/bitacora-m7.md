# Bitácora M7 · Antes y después

## Issue (https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/issues/16)
- **Mi borrador:** «Título: Agregar buscador en productos de cooperativa. Problema: Cuando una cooperativa tiene muchos productos, cuesta encontrar uno rápido para editarle el stock desde el celular. Propuesta: Agregar un input para buscar productos por nombre arriba de la lista. Criterios: Que filtre los productos al escribir y se vea bien en celular.»
- **Prompt de revisión:** «Revisá este issue como si lo tuvieras que resolver vos. Marcá qué falta para poder reproducirlo y qué frases son ambiguas. No lo reescribas: devolveme una lista de preguntas.»
- **Qué le sumé por la IA:** Se precisó que el buscador va en **ambas pantallas** (*Mis productos* y *Catálogo*), que consulta al **backend** (`GET /api/productos?buscar=...`), el comportamiento cuando no hay resultados (*"No se encontró el producto"* + botón para limpiar) y el criterio concreto en celular (`100 %` de ancho sin desplazamiento horizontal).
- **Qué descarté y por qué:** Se descartó especificar manualmente la implementación interna de mayúsculas/acentos en el código porque MySQL con `utf8mb4_unicode_ci` ya resuelve `LIKE ?` de forma eficiente sin lógica extra.

## PR (https://github.com/NataliaCalizaya/feria-andina-proyecto-integrador/pull/17)
- **Qué tuve que aclarar para que se entienda sin mí:** Que la búsqueda se resuelve en la API manteniendo el aislamiento estricto por `cooperativaId` para cooperativas, los pasos exactos para probarlo con los usuarios demo (`coop@feriaandina.org` y `comprador@feriaandina.org`) y el enlace `Closes #16`.

## Mensaje a Rosa
- **Borrador:** «Hola Rosa, implementamos un input de búsqueda en Mis productos y en el Catálogo conectado al endpoint de la API. Ahora cuando hagas un query por nombre filtra los ítems paginados sin usar scroll, y si no hay match te muestra un estado vacío para limpiar el filtro. No tenés que configurar nada; lo vas a ver en producción apenas se apruebe y mergee el PR en el próximo deploy.»
- **Versión final:**
  > Hola Rosa, sumamos un buscador por nombre tanto en **Mis productos** como en el **Catálogo**.
  >
  > Ahora podés escribir el nombre de un producto desde el celular para encontrarlo al instante y actualizar su stock o precio sin recorrer toda la lista. Si no hay coincidencias, te aparece un aviso con un botón para volver a ver todos tus productos.
  >
  > No tenés que hacer ni instalar nada: vas a ver la mejora apenas el equipo termine de revisar y publicar este cambio en la aplicación.
- **Jerga que saqué:** `input`, `endpoint de la API`, `query`, `ítems paginados`, `scroll`, `match`, `estado vacío`, `filtro`, `producción`, `PR`, `deploy`.
