export type RolUsuario = 'cooperativa' | 'comprador';

export interface UsuarioAutenticado {
  id: number;
  email: string;
  rol: RolUsuario;
  cooperativaId: number | null;
}

export interface UsuarioConCredenciales extends UsuarioAutenticado {
  passwordHash: string;
}

export interface CredencialesLogin {
  email: string;
  password: string;
}

export interface RespuestaLogin {
  token: string;
  usuario: UsuarioAutenticado;
}

export interface RespuestaMe {
  usuario: UsuarioAutenticado;
}

export interface CrearUsuarioInput {
  email: string;
  passwordHash: string;
  rol: RolUsuario;
  nombreCooperativa?: string;
}

export interface AuthRepository {
  buscarPorEmail(email: string): Promise<UsuarioConCredenciales | null>;
  buscarPorId(id: number): Promise<UsuarioAutenticado | null>;
  crearUsuario(datos: CrearUsuarioInput): Promise<UsuarioAutenticado>;
}
