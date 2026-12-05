import type { Pool, RowDataPacket } from 'mysql2/promise';
import type {
  AuthRepository,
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
  };
}
