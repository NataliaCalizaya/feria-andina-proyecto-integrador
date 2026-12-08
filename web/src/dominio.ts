/**
 * Tipos de dominio compartidos por toda la aplicación.
 */
export type RolUsuario = 'cooperativa' | 'comprador';

export type EstadoPedido = 'recibido' | 'preparado' | 'entregado';

export type EstadoCarga = 'inicial' | 'cargando' | 'listo' | 'error';

export interface UsuarioAutenticado {
  id: number;
  email: string;
  rol: RolUsuario;
  cooperativaId: number | null;
}
