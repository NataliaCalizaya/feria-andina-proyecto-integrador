import type { ReactNode } from 'react';
import { cx } from '../utilidades/clases';
import estilos from './Tarjeta.module.css';

export type VarianteTarjeta = 'producto' | 'pedido' | 'resumen' | 'plana';

const CLASES_VARIANTE: Record<VarianteTarjeta, string | undefined> = {
  producto: estilos.producto,
  pedido: estilos.pedido,
  resumen: estilos.resumen,
  plana: estilos.plana,
};

export interface TarjetaProps {
  variante?: VarianteTarjeta;
  children: ReactNode;
  className?: string;
}

export function Tarjeta({ variante = 'plana', children, className }: TarjetaProps) {
  return (
    <article className={cx(estilos.tarjeta, CLASES_VARIANTE[variante], className)}>
      {children}
    </article>
  );
}
