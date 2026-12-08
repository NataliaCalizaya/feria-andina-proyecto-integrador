import { useState } from 'react';
import { colorMarcador, inicialProducto } from '../utilidades/formato';
import estilos from './ImagenProducto.module.css';

export interface ImagenProductoProps {
  id: number;
  nombre: string;
  imagenUrl: string | null;
}

export function ImagenProducto({ id, nombre, imagenUrl }: ImagenProductoProps) {
  const [fallo, setFallo] = useState(false);

  if (imagenUrl === null || fallo) {
    return (
      <div
        className={estilos.marcador}
        style={{ backgroundColor: colorMarcador(id) }}
        aria-hidden="true"
      >
        <span className={estilos.inicial}>{inicialProducto(nombre)}</span>
      </div>
    );
  }

  return (
    <img
      className={estilos.imagen}
      src={imagenUrl}
      alt={nombre}
      loading="lazy"
      onError={() => setFallo(true)}
    />
  );
}
