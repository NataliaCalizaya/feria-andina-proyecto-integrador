import { Boton } from './Boton';
import estilos from './Paginacion.module.css';

export interface PaginacionProps {
  pagina: number;
  haySiguiente: boolean;
  deshabilitado?: boolean;
  onAnterior: () => void;
  onSiguiente: () => void;
}

export function Paginacion({
  pagina,
  haySiguiente,
  deshabilitado = false,
  onAnterior,
  onSiguiente,
}: PaginacionProps) {
  if (pagina <= 1 && !haySiguiente) {
    return null;
  }

  return (
    <nav className={estilos.paginacion} aria-label="Paginación">
      <Boton
        variante="secundario"
        tamano="compacto"
        onClick={onAnterior}
        disabled={pagina <= 1 || deshabilitado}
      >
        Anterior
      </Boton>
      <p className={estilos.pagina} aria-live="polite">
        Página {pagina}
      </p>
      <Boton
        variante="secundario"
        tamano="compacto"
        onClick={onSiguiente}
        disabled={!haySiguiente || deshabilitado}
      >
        Siguiente
      </Boton>
    </nav>
  );
}
