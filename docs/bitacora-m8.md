# Bitácora M8 · Mi pitch

- **Audiencia elegida:** Referentes técnicos en una instancia final de selección (evaluando perfil **Full Stack · QA**).
- **Guion 1 (palabras: 136):** «Hola, soy Bruno Argañaraz y participé en el desarrollo de Feria Andina junto a mis compañeros Sebastián y Natalia. Hicimos una aplicación web full-stack con Node.js, Express, TypeScript, React, Redux Toolkit, MySQL y Docker para cooperativas artesanales. El sistema tiene login con roles de comprador y cooperativa, ABM de productos con stock, carrito para hacer pedidos, cambio de estados y un panel de ventas. En mi caso trabajé en la base de datos con Docker, la parte de pedidos donde usamos transacciones para controlar el stock, el panel de ventas, mejoras de diseño en el login y las pantallas, y pruebas automatizadas con Vitest y Supertest. También configuramos integración continua con GitHub Actions y dockerizamos todo el proyecto para poder levantarlo fácilmente. Ahora les voy a mostrar una demostración en vivo de cómo funciona la aplicación.»
- **Prompt de ensayo:** «Actuá como referente técnico en una entrevista final. Revisá este pitch de 60 segundos para un rol Full Stack y QA sobre el proyecto Feria Andina. Marcá dónde falta el problema concreto, qué frases suenan a lista genérica de tecnologías y proponé una versión directa de ~150 palabras con evidencia verificable.»
- **Qué tomé de la IA:**
  - Arrancar con mi rol concreto (**Full Stack y QA**) y el dolor real del usuario (productoras como Rosa perdiendo 2 a 3 horas por día en WhatsApp y arriesgando sobreventa de piezas únicas).
  - Reemplazar la descripción genérica de tareas por decisiones técnicas y evidencia medible (`SELECT FOR UPDATE`, aislamiento por cooperativa, stack completo en Docker, 87 tests en verde, 0 usos de `any` y CI pasando en `main`).
  - Estructurar el texto en 4 bloques breves con pausas claras para mantenerlo dentro del minuto exacto.
- **Qué descarté y por qué:**
  - Descarté adjetivos grandilocuentes o tono de venta (por ejemplo «solución innovadora» o «arquitectura de clase mundial») porque ante un referente técnico restan credibilidad; dejé solo datos comprobables en el repositorio.
  - Descarté detallar las tareas de cada compañero dentro de este minuto para conservar el foco individual del pitch (el reparto del equipo se presenta luego en la demo grupal).
- **Guion final (palabras: 151, duración: ~58 s):**
  >Hola, soy Bruno Argañaraz. Con mi equipo creamos Feria Andina, una aplicación pensada para ayudar a cooperativas de artesanos del Norte Argentino a vender desde el celular.

Hoy, productoras como Rosa organizan todo por WhatsApp y cuadernos: pierden entre 2 y 3 horas por día respondiendo mensajes, a veces venden dos veces una pieza única que ya no les quedaba y a fin de mes no saben con claridad cuánto vendió cada producto.

Con Feria Andina, quien compra entra desde el teléfono, busca lo que le gusta y confirma su pedido en segundos. Y la cooperativa actualiza su stock, ve sus pedidos ordenados y consulta sus ventas por mes.

Mi trabajo fue asegurarme de que nunca se venda de más aunque dos personas compren al mismo tiempo, armar el resumen de ventas, mejorar cómo se ve y se siente la aplicación, y dejarla lista para que funcione igual en cualquier computadora. Ahora se las muestro.
- **Link al video:** https://drive.google.com/file/d/1_EVAGqN-YliEyVu-sTOux_buC48zb7nv/view?usp=sharing

