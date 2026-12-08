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

export interface ListarPedidosFiltro {
  cooperativaId?: number;
  compradorId?: number;
  pagina: number;
  limite: number;
}

export interface RespuestaPedidos {
  pedidos: Pedido[];
  pagina: number;
  limite: number;
}

export interface PedidosRepository {
  crearConStock(datos: CrearPedidoInput): Promise<Pedido>;
  buscarPorId(id: number): Promise<Pedido | null>;
  listar(filtro: ListarPedidosFiltro): Promise<Pedido[]>;
  cambiarEstado(id: number, estado: EstadoPedido): Promise<Pedido | null>;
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

const TRANSICIONES_PERMITIDAS: Record<EstadoPedido, EstadoPedido | null> = {
  recibido: 'preparado',
  preparado: 'entregado',
  entregado: null,
};

/**
 * Devuelve el siguiente estado permitido o null si ya no hay transición.
 */
export function obtenerSiguienteEstado(
  estadoActual: EstadoPedido,
): EstadoPedido | null {
  return TRANSICIONES_PERMITIDAS[estadoActual];
}

/**
 * Valida que la transición de estado sea estrictamente la siguiente permitida.
 */
export function esTransicionEstadoValida(
  estadoActual: EstadoPedido,
  estadoNuevo: EstadoPedido,
): boolean {
  return obtenerSiguienteEstado(estadoActual) === estadoNuevo;
}
