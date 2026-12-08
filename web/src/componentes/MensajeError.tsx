import type { ReactNode } from 'react';
import { cx } from '../utilidades/clases';
import estilos from './MensajeError.module.css';

export type VarianteMensaje =
  | 'error'
  | 'sesion'
  | 'permisos'
  | 'conflicto'
  | 'no-encontrado';

const CLASES_VARIANTE: Record<VarianteMensaje, string | undefined> = {
  error: estilos.error,
  sesion: estilos.sesion,
  permisos: estilos.permisos,
  conflicto: estilos.conflicto,
  'no-encontrado': estilos.noEncontrado,
};

export interface MensajeErrorProps {
  mensaje: string;
  variante?: VarianteMensaje;
  children?: ReactNode;
}

/**
 * Traduce un código HTTP al tratamiento visual del mensaje.
 */
export function varianteDesdeCodigo(codigo: number | null): VarianteMensaje {
  switch (codigo) {
    case 401:
      return 'sesion';
    case 403:
      return 'permisos';
    case 404:
      return 'no-encontrado';
    case 409:
      return 'conflicto';
    default:
      return 'error';
  }
}

export function MensajeError({ mensaje, variante = 'error', children }: MensajeErrorProps) {
  return (
    <div role="alert" className={cx(estilos.mensaje, CLASES_VARIANTE[variante])}>
      <p className={estilos.texto}>{mensaje}</p>
      {children !== undefined && <div className={estilos.acciones}>{children}</div>}
    </div>
  );
}
