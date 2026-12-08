export interface VentaPorProducto {
  productoId: number;
  nombre: string;
  unidadesVendidas: number;
  montoTotal: number;
}

export interface VentaPorMes {
  mes: string;
  pedidosEntregados: number;
  unidadesVendidas: number;
  montoTotal: number;
}

export interface ResumenVentas {
  mesFiltro: string | null;
  totalUnidades: number;
  totalMonto: number;
  porProducto: VentaPorProducto[];
  porMes: VentaPorMes[];
}

export interface RespuestaResumenVentas {
  resumen: ResumenVentas;
}

export interface FiltroVentas {
  cooperativaId: number;
  mes?: string;
}

export interface VentasRepository {
  obtenerResumen(filtro: FiltroVentas): Promise<ResumenVentas>;
}

const MES_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Valida el formato YYYY-MM para el filtro mensual de ventas.
 */
export function esMesValido(mes: string): boolean {
  return MES_REGEX.test(mes);
}
