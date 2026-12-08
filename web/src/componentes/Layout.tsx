import type { ReactNode } from 'react';
import type { UsuarioAutenticado } from '../dominio';
import type { Vista } from '../navegacion';
import { Encabezado } from './Encabezado';
import estilos from './Layout.module.css';

export interface LayoutProps {
  usuario: UsuarioAutenticado | null;
  vista: Vista;
  cantidadCarrito: number;
  onAbrirCarrito: () => void;
  onCerrarSesion: () => void;
  children: ReactNode;
}

export function Layout({
  usuario,
  vista,
  cantidadCarrito,
  onAbrirCarrito,
  onCerrarSesion,
  children,
}: LayoutProps) {
  return (
    <div className={estilos.pagina}>
      <a
        className={estilos.saltar}
        href="#contenido"
        onClick={(evento) => {
          evento.preventDefault();
          document.getElementById('contenido')?.focus();
        }}
      >
        Saltar al contenido
      </a>

      <Encabezado
        usuario={usuario}
        vista={vista}
        cantidadCarrito={cantidadCarrito}
        onAbrirCarrito={onAbrirCarrito}
        onCerrarSesion={onCerrarSesion}
      />

      <main id="contenido" className={estilos.contenido} tabIndex={-1}>
        {children}
      </main>

      <footer className={estilos.pie}>
        <p>Feria Andina · Cooperativa artesanal de los Andes</p>
      </footer>
    </div>
  );
}
