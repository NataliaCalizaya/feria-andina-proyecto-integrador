import mysql, { type Pool, type PoolOptions } from 'mysql2/promise';

export interface ConfiguracionBaseDeDatos {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
}

const PUERTO_MYSQL_POR_DEFECTO = 3306;
const LIMITE_CONEXIONES_POR_DEFECTO = 10;

function parsearPuerto(valor: string | undefined): number {
  if (valor === undefined || valor.trim() === '') {
    return PUERTO_MYSQL_POR_DEFECTO;
  }
  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error(`La variable DB_PORT es inválida: "${valor}".`);
  }
  return puerto;
}

export function leerConfiguracionDb(
  env: NodeJS.ProcessEnv = process.env,
): ConfiguracionBaseDeDatos {
  return {
    host: env.DB_HOST ?? '127.0.0.1',
    port: parsearPuerto(env.DB_PORT),
    user: env.DB_USER ?? 'feria_user',
    password: env.DB_PASSWORD ?? 'feria_pass_dev',
    database: env.DB_NAME ?? 'feria_andina',
    connectionLimit: LIMITE_CONEXIONES_POR_DEFECTO,
  };
}

/**
 * Crea un pool de conexiones MySQL (`mysql2/promise`) con configuración segura.
 */
export function crearBaseDeDatos(
  config: Partial<ConfiguracionBaseDeDatos> = {},
): Pool {
  const base = leerConfiguracionDb();
  const opciones: PoolOptions = {
    host: config.host ?? base.host,
    port: config.port ?? base.port,
    user: config.user ?? base.user,
    password: config.password ?? base.password,
    database: config.database ?? base.database,
    connectionLimit: config.connectionLimit ?? base.connectionLimit,
    charset: 'utf8mb4',
    waitForConnections: true,
    queueLimit: 0,
    namedPlaceholders: false,
    allowPublicKeyRetrieval: true,
  };

  return mysql.createPool(opciones);
}

/**
 * Ejecuta una consulta liviana para confirmar que el servidor MySQL responde.
 */
export async function verificarConexionDb(db: Pool): Promise<void> {
  await db.query('SELECT 1 AS ok');
}
