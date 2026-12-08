import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../utilidades/clases';
import estilos from './Boton.module.css';

export type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';
export type TamanoBoton = 'normal' | 'compacto';

export interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  cargando?: boolean;
  anchoCompleto?: boolean;
  textoCargando?: string;
  children: ReactNode;
}

const CLASES_VARIANTE: Record<VarianteBoton, string | undefined> = {
  primario: estilos.primario,
  secundario: estilos.secundario,
  fantasma: estilos.fantasma,
  peligro: estilos.peligro,
};

const CLASES_TAMANO: Record<TamanoBoton, string | undefined> = {
  normal: estilos.normal,
  compacto: estilos.compacto,
};

export function Boton({
  variante = 'primario',
  tamano = 'normal',
  cargando = false,
  anchoCompleto = false,
  textoCargando = 'Procesando...',
  disabled,
  className,
  children,
  type = 'button',
  ...resto
}: BotonProps) {
  return (
    <button
      type={type}
      className={cx(
        estilos.boton,
        CLASES_VARIANTE[variante],
        CLASES_TAMANO[tamano],
        anchoCompleto ? estilos.anchoCompleto : undefined,
        className,
      )}
      disabled={disabled === true || cargando}
      aria-busy={cargando ? true : undefined}
      {...resto}
    >
      {cargando ? textoCargando : children}
    </button>
  );
}
