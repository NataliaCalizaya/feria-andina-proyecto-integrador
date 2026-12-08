import type { ReactNode } from 'react';
import estilos from './EstadoVacio.module.css';

export interface EstadoVacioProps {
  titulo: string;
  descripcion: string;
  accion?: ReactNode;
}

export function EstadoVacio({ titulo, descripcion, accion }: EstadoVacioProps) {
  return (
    <section className={estilos.bloque} aria-label={titulo}>
      <h3 className={estilos.titulo}>{titulo}</h3>
      <p className={estilos.descripcion}>{descripcion}</p>
      {accion !== undefined && <div className={estilos.accion}>{accion}</div>}
    </section>
  );
}

export function EstadoCarga({ mensaje }: { mensaje: string }) {
  return (
    <p role="status" className={estilos.cargando}>
      {mensaje}
    </p>
  );
}
