import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { solicitarApi } from '../../api/cliente';
import type { EstadoCarga, EstadoPedido } from '../../dominio';
import type { Producto } from '../productos/productosSlice';
import { sesionExpirada } from '../auth/authSlice';

export type { EstadoPedido };

export interface ItemCarrito {
  productoId: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stockDisponible: number;
  cantidad: number;
}

export interface ItemPedido {
  id: number;
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  compradorId: number;
  estado: EstadoPedido;
  creadoEn: string;
  items: ItemPedido[];
  total: number;
}

interface RespuestaPedidoApi {
  pedido: Pedido;
}

interface RespuestaPedidosApi {
  pedidos: Pedido[];
  pagina: number;
  limite: number;
}

export interface EstadoPedidos {
  carrito: ItemCarrito[];
  estado: EstadoCarga;
  error: string | null;
  codigoError: number | null;
  ultimoPedido: Pedido | null;
  lista: Pedido[];
  estadoLista: EstadoCarga;
  errorLista: string | null;
  codigoLista: number | null;
  pagina: number;
  limite: number;
  haySiguiente: boolean;
  ultimaSolicitudLista: string | null;
  detalle: Pedido | null;
  estadoDetalle: EstadoCarga;
  errorDetalle: string | null;
  codigoDetalle: number | null;
  cambiandoEstadoId: number | null;
  errorCambioEstado: string | null;
  codigoCambioEstado: number | null;
}

const initialState: EstadoPedidos = {
  carrito: [],
  estado: 'inicial',
  error: null,
  codigoError: null,
  ultimoPedido: null,
  lista: [],
  estadoLista: 'inicial',
  errorLista: null,
  codigoLista: null,
  pagina: 1,
  limite: 20,
  haySiguiente: false,
  ultimaSolicitudLista: null,
  detalle: null,
  estadoDetalle: 'inicial',
  errorDetalle: null,
  codigoDetalle: null,
  cambiandoEstadoId: null,
  errorCambioEstado: null,
  codigoCambioEstado: null,
};

export const confirmarPedido = createAsyncThunk<
  Pedido,
  { token: string; items: Array<{ productoId: number; cantidad: number }> },
  { rejectValue: string }
>('pedidos/confirmar', async ({ token, items }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaPedidoApi>('/api/pedidos', {
    metodo: 'POST',
    token,
    cuerpo: { items },
  });

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(registrarCodigoErrorPedidos({ alcance: 'confirmacion', codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.pedido;
});

export const listarPedidos = createAsyncThunk<
  RespuestaPedidosApi,
  { token: string; pagina: number; limite: number },
  { rejectValue: string }
>('pedidos/listar', async ({ token, pagina, limite }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaPedidosApi>(
    `/api/pedidos?pagina=${pagina}&limite=${limite}`,
    { token },
  );

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(registrarCodigoErrorPedidos({ alcance: 'lista', codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos;
});

export const obtenerPedido = createAsyncThunk<
  Pedido,
  { token: string; id: number },
  { rejectValue: string }
>('pedidos/obtener', async ({ token, id }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaPedidoApi>(`/api/pedidos/${id}`, { token });

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(registrarCodigoErrorPedidos({ alcance: 'detalle', codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.pedido;
});

export const cambiarEstadoPedido = createAsyncThunk<
  Pedido,
  { token: string; pedidoId: number; estado: EstadoPedido },
  { rejectValue: string }
>('pedidos/cambiarEstado', async ({ token, pedidoId, estado }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaPedidoApi>(
    `/api/pedidos/${pedidoId}/estado`,
    { metodo: 'PATCH', token, cuerpo: { estado } },
  );

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(registrarCodigoErrorPedidos({ alcance: 'cambio', codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.pedido;
});

export type AlcanceErrorPedidos = 'confirmacion' | 'lista' | 'detalle' | 'cambio';

const pedidosSlice = createSlice({
  name: 'pedidos',
  initialState,
  reducers: {
    agregarAlCarrito(state, action: PayloadAction<Producto>) {
      const producto = action.payload;
      if (producto.stock <= 0) {
        return;
      }

      const cooperativaActual = state.carrito[0]?.cooperativaId;
      if (cooperativaActual !== undefined && cooperativaActual !== producto.cooperativaId) {
        state.error = `Tu pedido ya incluye productos de la Cooperativa #${cooperativaActual}. Para pedir de otra cooperativa, confirmá este pedido o vaciá el carrito.`;
        state.codigoError = null;
        return;
      }

      state.error = null;
      state.ultimoPedido = null;

      const existente = state.carrito.find((item) => item.productoId === producto.id);
      if (existente) {
        existente.cantidad = Math.min(existente.cantidad + 1, producto.stock);
        existente.stockDisponible = producto.stock;
        existente.precio = producto.precio;
        return;
      }

      state.carrito.push({
        productoId: producto.id,
        cooperativaId: producto.cooperativaId,
        nombre: producto.nombre,
        precio: producto.precio,
        stockDisponible: producto.stock,
        cantidad: 1,
      });
    },

    actualizarCantidadCarrito(
      state,
      action: PayloadAction<{ productoId: number; cantidad: number }>,
    ) {
      const { productoId, cantidad } = action.payload;
      const item = state.carrito.find((entrada) => entrada.productoId === productoId);
      if (!item) {
        return;
      }

      if (!Number.isInteger(cantidad) || cantidad < 1) {
        return;
      }

      item.cantidad = cantidad;
      state.error = null;
      state.codigoError = null;
    },

    quitarDelCarrito(state, action: PayloadAction<number>) {
      state.carrito = state.carrito.filter((item) => item.productoId !== action.payload);
      state.error = null;
      state.codigoError = null;
    },

    limpiarCarrito(state) {
      state.carrito = [];
      state.error = null;
      state.codigoError = null;
      state.estado = 'inicial';
      state.ultimoPedido = null;
    },

    limpiarErroresCarrito(state) {
      state.error = null;
      state.codigoError = null;
    },

    registrarCodigoErrorPedidos(
      state,
      action: PayloadAction<{ alcance: AlcanceErrorPedidos; codigo: number }>,
    ) {
      const { alcance, codigo } = action.payload;
      if (alcance === 'confirmacion') {
        state.codigoError = codigo;
        return;
      }
      if (alcance === 'lista') {
        state.codigoLista = codigo;
        return;
      }
      if (alcance === 'detalle') {
        state.codigoDetalle = codigo;
        return;
      }
      state.codigoCambioEstado = codigo;
    },

    limpiarPedidos() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(confirmarPedido.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
        state.codigoError = null;
      })
      .addCase(confirmarPedido.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.ultimoPedido = action.payload;
        state.carrito = [];
        state.error = null;
        state.codigoError = null;
      })
      .addCase(confirmarPedido.rejected, (state, action) => {
        // Ante 409 por stock, el carrito se conserva intacto.
        state.estado = 'error';
        state.error = action.payload ?? 'No se pudo confirmar el pedido.';
      })
      .addCase(listarPedidos.pending, (state, action) => {
        state.estadoLista = 'cargando';
        state.errorLista = null;
        state.codigoLista = null;
        state.ultimaSolicitudLista = action.meta.requestId;
      })
      .addCase(listarPedidos.fulfilled, (state, action) => {
        if (state.ultimaSolicitudLista !== action.meta.requestId) {
          return;
        }
        state.estadoLista = 'listo';
        state.lista = action.payload.pedidos;
        state.pagina = action.payload.pagina;
        state.limite = action.payload.limite;
        state.haySiguiente = action.payload.pedidos.length === action.payload.limite;
      })
      .addCase(listarPedidos.rejected, (state, action) => {
        if (state.ultimaSolicitudLista !== action.meta.requestId) {
          return;
        }
        state.estadoLista = 'error';
        state.errorLista = action.payload ?? 'No se pudieron cargar los pedidos.';
      })
      .addCase(obtenerPedido.pending, (state) => {
        state.estadoDetalle = 'cargando';
        state.errorDetalle = null;
        state.codigoDetalle = null;
        state.detalle = null;
      })
      .addCase(obtenerPedido.fulfilled, (state, action) => {
        state.estadoDetalle = 'listo';
        state.detalle = action.payload;
      })
      .addCase(obtenerPedido.rejected, (state, action) => {
        state.estadoDetalle = 'error';
        state.errorDetalle = action.payload ?? 'No se pudo cargar el pedido.';
      })
      .addCase(cambiarEstadoPedido.pending, (state, action) => {
        state.cambiandoEstadoId = action.meta.arg.pedidoId;
        state.errorCambioEstado = null;
        state.codigoCambioEstado = null;
      })
      .addCase(cambiarEstadoPedido.fulfilled, (state, action) => {
        state.cambiandoEstadoId = null;
        state.detalle = action.payload;
        state.lista = state.lista.map((pedido) =>
          pedido.id === action.payload.id ? action.payload : pedido,
        );
      })
      .addCase(cambiarEstadoPedido.rejected, (state, action) => {
        state.cambiandoEstadoId = null;
        state.errorCambioEstado =
          action.payload ?? 'No se pudo actualizar el estado del pedido.';
      });
  },
});

export const {
  agregarAlCarrito,
  actualizarCantidadCarrito,
  quitarDelCarrito,
  limpiarCarrito,
  limpiarErroresCarrito,
  limpiarPedidos,
  registrarCodigoErrorPedidos,
} = pedidosSlice.actions;

export const pedidosReducer = pedidosSlice.reducer;
