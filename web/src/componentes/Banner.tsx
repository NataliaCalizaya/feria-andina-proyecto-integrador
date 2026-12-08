import type { ReactNode } from 'react';
import estilos from './Banner.module.css';

export interface BannerProps {
  sobreTitulo: string;
  titulo: ReactNode;
  descripcion: string;
  imagenUrl: string;
  imagenAlt: string;
  accion?: ReactNode;
}

export function Banner({
  sobreTitulo,
  titulo,
  descripcion,
  imagenUrl,
  imagenAlt,
  accion,
}: BannerProps) {
  return (
    <section className={estilos.banner} aria-labelledby="titulo-banner">
      <div className={estilos.contenido}>
        <p className={estilos.sobreTitulo}>{sobreTitulo}</p>
        <h2 id="titulo-banner" className={estilos.titulo}>
          {titulo}
        </h2>
        <p className={estilos.descripcion}>{descripcion}</p>
        {accion !== undefined && <div className={estilos.accion}>{accion}</div>}
      </div>

      <div className={estilos.media}>
        <img src={imagenUrl} alt={imagenAlt} loading="lazy" />
      </div>
    </section>
  );
}
