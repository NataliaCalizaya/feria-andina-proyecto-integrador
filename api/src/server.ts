import { crearApp } from './app.js';
import { crearBaseDeDatos, verificarConexionDb } from './db.js';

const puerto = Number(process.env.PORT ?? 3001);
const db = crearBaseDeDatos();
const app = crearApp(db);

async function iniciarServidor(): Promise<void> {
  await verificarConexionDb(db);

  const servidor = app.listen(puerto, () => {
    console.log(`API Feria Andina escuchando en http://localhost:${puerto}`);
  });

  const cerrar = (): void => {
    servidor.close(() => {
      void db.end();
    });
  };

  process.on('SIGINT', cerrar);
  process.on('SIGTERM', cerrar);
}

iniciarServidor().catch((err: unknown) => {
  const mensaje = err instanceof Error ? err.message : String(err);
  console.error(
    `No se pudo iniciar la API (verificar MySQL en Docker): ${mensaje}`,
  );
  void db.end();
  process.exit(1);
});
