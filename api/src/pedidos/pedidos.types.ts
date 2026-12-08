export type EstadoPedido = 'recibido' | 'preparado' | 'entregado';

export interface ItemPedidoInput {
  productoId: number;
  cantidad: number;
}

export interface CrearPedidoInput {
  compradorId: number;
  items: ItemPedidoInput[];
}

export interface ItemPedido {
  id: number;
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  compradorId: number;
  estado: EstadoPedido;
  creadoEn: string;
  items: ItemPedido[];
  total: number;
}

export interface RespuestaPedido {
  pedido: Pedido;
}

export interface PedidosRepository {
  crearConStock(datos: CrearPedidoInput): Promise<Pedido>;
  buscarPorId(id: number): Promise<Pedido | null>;
}

/**
 * Calcula subtotal por ítem y total general del pedido.
 */
export function calcularTotalPedido(
  items: ReadonlyArray<{ cantidad: number; precioUnitario: number }>,
): number {
  return items.reduce(
    (acumulado, item) => acumulado + item.cantidad * item.precioUnitario,
    0,
  );
}
