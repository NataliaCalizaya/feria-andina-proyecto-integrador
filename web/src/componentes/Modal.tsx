import { useId, type ReactNode } from 'react';
import { useDialogo } from '../utilidades/useDialogo';
import estilos from './Modal.module.css';

export interface ModalProps {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  puedeCerrar?: boolean;
}

export function Modal({
  abierto,
  titulo,
  onCerrar,
  children,
  puedeCerrar = true,
}: ModalProps) {
  const idTitulo = useId();
  const contenedor = useDialogo(abierto, onCerrar, puedeCerrar);

  if (!abierto) {
    return null;
  }

  return (
    <div
      className={estilos.overlay}
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && puedeCerrar) {
          onCerrar();
        }
      }}
    >
      <div
        ref={contenedor}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className={estilos.dialogo}
      >
        <header className={estilos.encabezado}>
          <h2 id={idTitulo} className={estilos.titulo}>
            {titulo}
          </h2>
          <button
            type="button"
            className={estilos.cerrar}
            onClick={onCerrar}
            disabled={!puedeCerrar}
            aria-label="Cerrar"
          >
            Cerrar
          </button>
        </header>
        <div className={estilos.cuerpo}>{children}</div>
      </div>
    </div>
  );
}
