import type { Pool, RowDataPacket } from 'mysql2/promise';
import type {
  FiltroVentas,
  ResumenVentas,
  VentaPorMes,
  VentaPorProducto,
  VentasRepository,
} from './ventas.types.js';

interface FilaVentaProducto extends RowDataPacket {
  producto_id: number;
  nombre: string;
  unidades_vendidas: number | string;
  monto_total: number | string;
}

interface FilaVentaMes extends RowDataPacket {
  mes: string;
  pedidos_entregados: number | string;
  unidades_vendidas: number | string;
  monto_total: number | string;
}

export function crearVentasRepositoryMySql(db: Pool): VentasRepository {
  return {
    async obtenerResumen(filtro: FiltroVentas): Promise<ResumenVentas> {
      const tieneMes = filtro.mes !== undefined;
      const parametros: Array<number | string> = tieneMes
        ? [filtro.cooperativaId, filtro.mes as string]
        : [filtro.cooperativaId];

      const condicionMes = tieneMes
        ? "AND DATE_FORMAT(p.creado_en, '%Y-%m') = ?"
        : '';

      const [filasProductos] = await db.execute<FilaVentaProducto[]>(
        `
          SELECT
            pi.producto_id,
            pr.nombre,
            SUM(pi.cantidad) AS unidades_vendidas,
            SUM(pi.cantidad * pi.precio_unitario) AS monto_total
          FROM pedidos p
          INNER JOIN pedido_items pi ON pi.pedido_id = p.id
          INNER JOIN productos pr ON pr.id = pi.producto_id
          WHERE p.cooperativa_id = ?
            AND p.estado = 'entregado'
            ${condicionMes}
          GROUP BY pi.producto_id, pr.nombre
          ORDER BY monto_total DESC, pi.producto_id ASC
        `,
        parametros,
      );

      const [filasMeses] = await db.execute<FilaVentaMes[]>(
        `
          SELECT
            DATE_FORMAT(p.creado_en, '%Y-%m') AS mes,
            COUNT(DISTINCT p.id) AS pedidos_entregados,
            SUM(pi.cantidad) AS unidades_vendidas,
            SUM(pi.cantidad * pi.precio_unitario) AS monto_total
          FROM pedidos p
          INNER JOIN pedido_items pi ON pi.pedido_id = p.id
          WHERE p.cooperativa_id = ?
            AND p.estado = 'entregado'
            ${condicionMes}
          GROUP BY mes
          ORDER BY mes DESC
        `,
        parametros,
      );

      const porProducto: VentaPorProducto[] = filasProductos.map((fila) => ({
        productoId: fila.producto_id,
        nombre: fila.nombre,
        unidadesVendidas: Number(fila.unidades_vendidas),
        montoTotal: Number(fila.monto_total),
      }));

      const porMes: VentaPorMes[] = filasMeses.map((fila) => ({
        mes: fila.mes,
        pedidosEntregados: Number(fila.pedidos_entregados),
        unidadesVendidas: Number(fila.unidades_vendidas),
        montoTotal: Number(fila.monto_total),
      }));

      const totalUnidades = porProducto.reduce(
        (acumulado, item) => acumulado + item.unidadesVendidas,
        0,
      );
      const totalMonto = porProducto.reduce(
        (acumulado, item) => acumulado + item.montoTotal,
        0,
      );

      return {
        mesFiltro: filtro.mes ?? null,
        totalUnidades,
        totalMonto,
        porProducto,
        porMes,
      };
    },
  };
}
