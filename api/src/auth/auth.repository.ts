import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ErrorAplicacion } from '../middlewares/error.middleware.js';
import type {
  AuthRepository,
  CrearUsuarioInput,
  RolUsuario,
  UsuarioAutenticado,
  UsuarioConCredenciales,
} from './auth.types.js';

interface FilaUsuarioCredenciales extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  rol: RolUsuario;
  cooperativa_id: number | null;
}

interface FilaUsuarioPublico extends RowDataPacket {
  id: number;
  email: string;
  rol: RolUsuario;
  cooperativa_id: number | null;
}

interface FilaCooperativaId extends RowDataPacket {
  id: number;
}

function esErrorDuplicadoSql(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  return (err as { code?: unknown }).code === 'ER_DUP_ENTRY';
}

export function crearAuthRepositoryMySql(db: Pool): AuthRepository {
  return {
    async buscarPorEmail(email: string): Promise<UsuarioConCredenciales | null> {
      const [filas] = await db.execute<FilaUsuarioCredenciales[]>(
        `
          SELECT id, email, password_hash, rol, cooperativa_id
          FROM usuarios
          WHERE email = ?
          LIMIT 1
        `,
        [email],
      );

      const fila = filas[0];
      if (!fila) {
        return null;
      }

      return {
        id: fila.id,
        email: fila.email,
        passwordHash: fila.password_hash,
        rol: fila.rol,
        cooperativaId: fila.cooperativa_id,
      };
    },

    async buscarPorId(id: number): Promise<UsuarioAutenticado | null> {
      const [filas] = await db.execute<FilaUsuarioPublico[]>(
        `
          SELECT id, email, rol, cooperativa_id
          FROM usuarios
          WHERE id = ?
          LIMIT 1
        `,
        [id],
      );

      const fila = filas[0];
      if (!fila) {
        return null;
      }

      return {
        id: fila.id,
        email: fila.email,
        rol: fila.rol,
        cooperativaId: fila.cooperativa_id,
      };
    },

    async crearUsuario(datos: CrearUsuarioInput): Promise<UsuarioAutenticado> {
      const conn = await db.getConnection();

      try {
        await conn.beginTransaction();

        let cooperativaId: number | null = null;

        if (datos.rol === 'cooperativa' && datos.nombreCooperativa) {
          const [cooperativas] = await conn.execute<FilaCooperativaId[]>(
            `
              SELECT id
              FROM cooperativas
              WHERE nombre = ?
              LIMIT 1
            `,
            [datos.nombreCooperativa],
          );

          const existente = cooperativas[0];
          if (existente) {
            cooperativaId = existente.id;
          } else {
            const [nuevaCoop] = await conn.execute<ResultSetHeader>(
              `
                INSERT INTO cooperativas (nombre)
                VALUES (?)
              `,
              [datos.nombreCooperativa],
            );
            cooperativaId = nuevaCoop.insertId;
          }
        }

        const [resultado] = await conn.execute<ResultSetHeader>(
          `
            INSERT INTO usuarios (email, password_hash, rol, cooperativa_id)
            VALUES (?, ?, ?, ?)
          `,
          [datos.email, datos.passwordHash, datos.rol, cooperativaId],
        );

        await conn.commit();

        return {
          id: resultado.insertId,
          email: datos.email,
          rol: datos.rol,
          cooperativaId,
        };
      } catch (err: unknown) {
        await conn.rollback();
        if (esErrorDuplicadoSql(err)) {
          throw new ErrorAplicacion(
            409,
            'Ya existe una cuenta registrada con ese email.',
          );
        }
        throw err;
      } finally {
        conn.release();
      }
    },
  };
}
