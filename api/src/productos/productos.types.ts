export interface Producto {
  id: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl: string | null;
}

export interface CrearProductoInput {
  cooperativaId: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl?: string | null;
}

export interface ActualizarProductoInput {
  nombre?: string;
  precio?: number;
  stock?: number;
  imagenUrl?: string | null;
}

export interface FiltroProductos {
  cooperativaId?: number;
  buscar?: string;
  pagina: number;
  limite: number;
}

export interface RespuestaProductos {
  productos: Producto[];
  pagina: number;
  limite: number;
}

export interface RespuestaProducto {
  producto: Producto;
}

export interface RespuestaEliminacion {
  eliminado: boolean;
  id: number;
}

export interface RespuestaImagenProducto {
  imagenUrl: string;
}

export interface ProductosRepository {
  listar(filtro: FiltroProductos): Promise<Producto[]>;
  buscarPorId(id: number): Promise<Producto | null>;
  crear(datos: CrearProductoInput): Promise<Producto>;
  actualizar(id: number, datos: ActualizarProductoInput): Promise<Producto | null>;
  eliminar(id: number): Promise<boolean>;
}
