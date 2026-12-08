const FORMATO_MONEDA = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const FORMATO_FECHA = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });

export function formatearMoneda(valor: number): string {
  return FORMATO_MONEDA.format(valor);
}

export function formatearFecha(valor: string): string {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return valor;
  }
  return FORMATO_FECHA.format(fecha);
}

const PALETA_MARCADOR = ['#c9b8a8', '#a9b2a0', '#d6c3a1', '#c2a196', '#bfb3a4'] as const;

/**
 * Color estable para el marcador de imagen de un producto, derivado de su id.
 */
export function colorMarcador(id: number): string {
  const indice = Math.abs(id) % PALETA_MARCADOR.length;
  return PALETA_MARCADOR[indice] ?? PALETA_MARCADOR[0];
}

export function inicialProducto(nombre: string): string {
  const limpio = nombre.trim();
  return limpio.length > 0 ? limpio.charAt(0).toUpperCase() : '?';
}
