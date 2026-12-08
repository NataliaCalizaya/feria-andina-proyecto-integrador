import type { EstadoPedido } from '../dominio';

export type VarianteEtiqueta =
  | 'neutral'
  | 'acento'
  | 'exito'
  | 'advertencia'
  | 'peligro';

const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  recibido: 'Recibido',
  preparado: 'Preparado',
  entregado: 'Entregado',
};

const VARIANTES_ESTADO: Record<EstadoPedido, VarianteEtiqueta> = {
  recibido: 'neutral',
  preparado: 'acento',
  entregado: 'exito',
};

export function etiquetaEstadoPedido(estado: EstadoPedido): string {
  return ETIQUETAS_ESTADO[estado];
}

export function varianteEstadoPedido(estado: EstadoPedido): VarianteEtiqueta {
  return VARIANTES_ESTADO[estado];
}

const SIGUIENTE_ESTADO: Record<EstadoPedido, EstadoPedido | null> = {
  recibido: 'preparado',
  preparado: 'entregado',
  entregado: null,
};

/**
 * Devuelve el único estado al que puede avanzar un pedido.
 */
export function siguienteEstadoPedido(estado: EstadoPedido): EstadoPedido | null {
  return SIGUIENTE_ESTADO[estado];
}

export function etiquetaAccionEstado(estado: EstadoPedido): string | null {
  const siguiente = siguienteEstadoPedido(estado);
  if (siguiente === null) {
    return null;
  }
  return siguiente === 'preparado'
    ? 'Marcar como preparado'
    : 'Marcar como entregado';
}

const UMBRAL_STOCK_BAJO = 5;

export function varianteStock(stock: number): VarianteEtiqueta {
  if (stock <= 0) {
    return 'peligro';
  }
  return stock <= UMBRAL_STOCK_BAJO ? 'advertencia' : 'neutral';
}

export function etiquetaStock(stock: number): string {
  if (stock <= 0) {
    return 'Sin stock';
  }
  return stock <= UMBRAL_STOCK_BAJO ? 'Stock bajo' : 'Disponible';
}

export function etiquetaComercial(stock: number): string {
  if (stock <= 0) {
    return 'Sin stock';
  }
  return stock <= UMBRAL_STOCK_BAJO ? 'Últimas unidades' : 'Hecho a mano';
}

export function esStockBajo(stock: number): boolean {
  return stock <= UMBRAL_STOCK_BAJO;
}
