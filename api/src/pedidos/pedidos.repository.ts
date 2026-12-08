import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ErrorAplicacion } from '../middlewares/error.middleware.js';
import {
  calcularTotalPedido,
  type CrearPedidoInput,
  type EstadoPedido,
  type ItemPedido,
  type Pedido,
  type PedidosRepository,
} from './pedidos.types.js';

interface FilaProductoBloqueado extends RowDataPacket {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: number;
  stock: number;
}

interface FilaPedido extends RowDataPacket {
  id: number;
  cooperativa_id: number;
  comprador_id: number;
  estado: EstadoPedido;
  creado_en: Date | string;
}

interface FilaItemPedido extends RowDataPacket {
  id: number;
  producto_id: number;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
}

function normalizarFechaIso(valor: Date | string): string {
  return valor instanceof Date ? valor.toISOString() : String(valor);
}

export function crearPedidosRepositoryMySql(db: Pool): PedidosRepository {
  return {
    async crearConStock(datos: CrearPedidoInput): Promise<Pedido> {
      const conn = await db.getConnection();

      try {
        await conn.beginTransaction();

        // Orden determinista por productoId para evitar deadlocks en FOR UPDATE.
        const itemsOrdenados = [...datos.items].sort(
          (a, b) => a.productoId - b.productoId,
        );

        const productosBloqueados: Array<{
          productoId: number;
          cooperativaId: number;
          nombre: string;
          precioUnitario: number;
          cantidad: number;
        }> = [];

        let cooperativaPedido: number | null = null;

        for (const item of itemsOrdenados) {
          const [filas] = await conn.execute<FilaProductoBloqueado[]>(
            `
              SELECT id, cooperativa_id, nombre, precio, stock
              FROM productos
              WHERE id = ?
              FOR UPDATE
            `,
            [item.productoId],
          );

          const producto = filas[0];
          if (!producto) {
            throw new ErrorAplicacion(
              404,
              `Producto #${item.productoId} no encontrado.`,
            );
          }

          if (cooperativaPedido === null) {
            cooperativaPedido = producto.cooperativa_id;
          } else if (cooperativaPedido !== producto.cooperativa_id) {
            throw new ErrorAplicacion(
              400,
              'Todos los productos de un pedido deben pertenecer a la misma cooperativa.',
            );
          }

          if (producto.stock < item.cantidad) {
            throw new ErrorAplicacion(
              409,
              `Stock insuficiente para "${producto.nombre}" (disponible: ${producto.stock}, solicitado: ${item.cantidad}).`,
            );
          }

          productosBloqueados.push({
            productoId: producto.id,
            cooperativaId: producto.cooperativa_id,
            nombre: producto.nombre,
            precioUnitario: producto.precio,
            cantidad: item.cantidad,
          });
        }

        if (cooperativaPedido === null) {
          throw new ErrorAplicacion(
            400,
            'El pedido debe incluir al menos un producto.',
          );
        }

        for (const item of productosBloqueados) {
          const [actualizacion] = await conn.execute<ResultSetHeader>(
            `
              UPDATE productos
              SET stock = stock - ?
              WHERE id = ? AND stock >= ?
            `,
            [item.cantidad, item.productoId, item.cantidad],
          );

          if (actualizacion.affectedRows !== 1) {
            throw new ErrorAplicacion(
              409,
              `Stock insuficiente para "${item.nombre}".`,
            );
          }
        }

        const [resultadoPedido] = await conn.execute<ResultSetHeader>(
          `
            INSERT INTO pedidos (cooperativa_id, comprador_id, estado)
            VALUES (?, ?, 'recibido')
          `,
          [cooperativaPedido, datos.compradorId],
        );

        const pedidoId = resultadoPedido.insertId;
        const itemsGuardados: ItemPedido[] = [];

        for (const item of productosBloqueados) {
          const [resultadoItem] = await conn.execute<ResultSetHeader>(
            `
              INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
              VALUES (?, ?, ?, ?)
            `,
            [pedidoId, item.productoId, item.cantidad, item.precioUnitario],
          );

          itemsGuardados.push({
            id: resultadoItem.insertId,
            productoId: item.productoId,
            nombre: item.nombre,
            cantidad: item.cantidad,
            precioUnitario: item.precioUnitario,
            subtotal: item.cantidad * item.precioUnitario,
          });
        }

        await conn.commit();

        return {
          id: pedidoId,
          cooperativaId: cooperativaPedido,
          compradorId: datos.compradorId,
          estado: 'recibido',
          creadoEn: new Date().toISOString(),
          items: itemsGuardados,
          total: calcularTotalPedido(itemsGuardados),
        };
      } catch (err: unknown) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    },

    async buscarPorId(id: number): Promise<Pedido | null> {
      const [filasPedido] = await db.execute<FilaPedido[]>(
        `
          SELECT id, cooperativa_id, comprador_id, estado, creado_en
          FROM pedidos
          WHERE id = ?
          LIMIT 1
        `,
        [id],
      );

      const filaPedido = filasPedido[0];
      if (!filaPedido) {
        return null;
      }

      const [filasItems] = await db.execute<FilaItemPedido[]>(
        `
          SELECT pi.id, pi.producto_id, p.nombre, pi.cantidad, pi.precio_unitario
          FROM pedido_items pi
          INNER JOIN productos p ON p.id = pi.producto_id
          WHERE pi.pedido_id = ?
          ORDER BY pi.id ASC
        `,
        [id],
      );

      const items: ItemPedido[] = filasItems.map((fila) => ({
        id: fila.id,
        productoId: fila.producto_id,
        nombre: fila.nombre,
        cantidad: fila.cantidad,
        precioUnitario: fila.precio_unitario,
        subtotal: fila.cantidad * fila.precio_unitario,
      }));

      return {
        id: filaPedido.id,
        cooperativaId: filaPedido.cooperativa_id,
        compradorId: filaPedido.comprador_id,
        estado: filaPedido.estado,
        creadoEn: normalizarFechaIso(filaPedido.creado_en),
        items,
        total: calcularTotalPedido(items),
      };
    },
  };
}
