import type { ReactNode } from 'react';
import type { RolUsuario, UsuarioAutenticado } from '../dominio';
import { MensajeError } from './MensajeError';

export interface RutaProtegidaProps {
  usuario: UsuarioAutenticado | null;
  rol: RolUsuario;
  children: ReactNode;
}

/**
 * Guarda defensiva por rol. La resolución principal de rutas ocurre en App,
 * pero este componente evita renderizar contenido de otro rol por error.
 */
export function RutaProtegida({ usuario, rol, children }: RutaProtegidaProps) {
  if (usuario !== null && usuario.rol === rol) {
    return <>{children}</>;
  }

  return (
    <MensajeError
      variante="permisos"
      mensaje="No tenés permisos para acceder a esta sección con la cuenta actual."
    />
  );
}
