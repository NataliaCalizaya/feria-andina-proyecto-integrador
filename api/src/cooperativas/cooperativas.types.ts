export interface CooperativaResumen {
  id: number;
  nombre: string;
  cantidadProductos: number;
}

export interface RespuestaCooperativas {
  cooperativas: CooperativaResumen[];
}

export interface CooperativasRepository {
  listar(): Promise<CooperativaResumen[]>;
}
