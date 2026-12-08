import type { ReactNode } from 'react';
import { cx } from '../utilidades/clases';
import type { VarianteEtiqueta } from '../utilidades/estados';
import estilos from './EtiquetaEstado.module.css';

export type { VarianteEtiqueta };

const CLASES_VARIANTE: Record<VarianteEtiqueta, string | undefined> = {
  neutral: estilos.neutral,
  acento: estilos.acento,
  exito: estilos.exito,
  advertencia: estilos.advertencia,
  peligro: estilos.peligro,
};

export interface EtiquetaEstadoProps {
  variante?: VarianteEtiqueta;
  children: ReactNode;
}

export function EtiquetaEstado({ variante = 'neutral', children }: EtiquetaEstadoProps) {
  return (
    <span className={cx(estilos.etiqueta, CLASES_VARIANTE[variante])}>{children}</span>
  );
}
