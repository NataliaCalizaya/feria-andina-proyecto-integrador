import type { Pool, RowDataPacket } from 'mysql2/promise';
import type {
  CooperativaResumen,
  CooperativasRepository,
} from './cooperativas.types.js';

interface FilaCooperativaResumen extends RowDataPacket {
  id: number;
  nombre: string;
  cantidad_productos: number | string;
}

const LIMITE_COOPERATIVAS = 50;

export function crearCooperativasRepositoryMySql(
  db: Pool,
): CooperativasRepository {
  return {
    async listar(): Promise<CooperativaResumen[]> {
      const [filas] = await db.query<FilaCooperativaResumen[]>(
        `
          SELECT
            c.id,
            c.nombre,
            COUNT(p.id) AS cantidad_productos
          FROM cooperativas c
          LEFT JOIN productos p ON p.cooperativa_id = c.id
          GROUP BY c.id, c.nombre
          ORDER BY c.id ASC
          LIMIT ?
        `,
        [LIMITE_COOPERATIVAS],
      );

      return filas.map((fila) => ({
        id: fila.id,
        nombre: fila.nombre,
        cantidadProductos: Number(fila.cantidad_productos),
      }));
    },
  };
}
