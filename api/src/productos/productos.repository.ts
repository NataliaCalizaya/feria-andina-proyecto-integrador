import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type {
  ActualizarProductoInput,
  CrearProductoInput,
  FiltroProductos,
  Producto,
  ProductosRepository,
} from './productos.types.js';

interface FilaProducto extends RowDataPacket {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagen_url: string | null;
}

function mapearProducto(fila: FilaProducto): Producto {
  return {
    id: fila.id,
    cooperativaId: fila.cooperativa_id,
    nombre: fila.nombre,
    precio: fila.precio,
    stock: fila.stock,
    imagenUrl: fila.imagen_url,
  };
}

export function crearProductosRepositoryMySql(db: Pool): ProductosRepository {
  return {
    async listar(filtro: FiltroProductos): Promise<Producto[]> {
      const offset = (filtro.pagina - 1) * filtro.limite;
      const condiciones: string[] = [];
      const parametros: Array<string | number> = [];

      if (filtro.cooperativaId !== undefined) {
        condiciones.push('cooperativa_id = ?');
        parametros.push(filtro.cooperativaId);
      }

      if (filtro.buscar !== undefined) {
        const terminoEscapado = filtro.buscar.replace(/[%_\\]/g, '\\$&');
        condiciones.push('nombre LIKE ?');
        parametros.push(`%${terminoEscapado}%`);
      }

      const clausulaWhere =
        condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

      const [filas] = await db.query<FilaProducto[]>(
        `
          SELECT id, cooperativa_id, nombre, precio, stock, imagen_url
          FROM productos
          ${clausulaWhere}
          ORDER BY id ASC
          LIMIT ? OFFSET ?
        `,
        [...parametros, filtro.limite, offset],
      );
      return filas.map(mapearProducto);
    },

    async buscarPorId(id: number): Promise<Producto | null> {
      const [filas] = await db.execute<FilaProducto[]>(
        `
          SELECT id, cooperativa_id, nombre, precio, stock, imagen_url
          FROM productos
          WHERE id = ?
          LIMIT 1
        `,
        [id],
      );

      const fila = filas[0];
      return fila ? mapearProducto(fila) : null;
    },

    async crear(datos: CrearProductoInput): Promise<Producto> {
      const imagenUrl = datos.imagenUrl ?? null;
      const [resultado] = await db.execute<ResultSetHeader>(
        `
          INSERT INTO productos (cooperativa_id, nombre, precio, stock, imagen_url)
          VALUES (?, ?, ?, ?, ?)
        `,
        [datos.cooperativaId, datos.nombre, datos.precio, datos.stock, imagenUrl],
      );

      return {
        id: resultado.insertId,
        cooperativaId: datos.cooperativaId,
        nombre: datos.nombre,
        precio: datos.precio,
        stock: datos.stock,
        imagenUrl,
      };
    },

    async actualizar(
      id: number,
      datos: ActualizarProductoInput,
    ): Promise<Producto | null> {
      const asignaciones: string[] = [];
      const valores: Array<string | number | null> = [];

      if (datos.nombre !== undefined) {
        asignaciones.push('nombre = ?');
        valores.push(datos.nombre);
      }
      if (datos.precio !== undefined) {
        asignaciones.push('precio = ?');
        valores.push(datos.precio);
      }
      if (datos.stock !== undefined) {
        asignaciones.push('stock = ?');
        valores.push(datos.stock);
      }
      if (datos.imagenUrl !== undefined) {
        asignaciones.push('imagen_url = ?');
        valores.push(datos.imagenUrl);
      }

      if (asignaciones.length === 0) {
        return this.buscarPorId(id);
      }

      valores.push(id);
      await db.execute<ResultSetHeader>(
        `
          UPDATE productos
          SET ${asignaciones.join(', ')}
          WHERE id = ?
        `,
        valores,
      );

      return this.buscarPorId(id);
    },

    async eliminar(id: number): Promise<boolean> {
      const [resultado] = await db.execute<ResultSetHeader>(
        `
          DELETE FROM productos
          WHERE id = ?
        `,
        [id],
      );

      return resultado.affectedRows > 0;
    },
  };
}
