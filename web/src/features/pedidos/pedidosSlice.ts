import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { EstadoCarga } from '../auth/authSlice';
import type { Producto } from '../productos/productosSlice';

export type EstadoPedido = 'recibido' | 'preparado' | 'entregado';

export interface ItemCarrito {
  productoId: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stockDisponible: number;
  cantidad: number;
}

export interface ItemPedidoConfirmado {
  id: number;
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface PedidoConfirmado {
  id: number;
  cooperativaId: number;
  compradorId: number;
  estado: EstadoPedido;
  creadoEn: string;
  items: ItemPedidoConfirmado[];
  total: number;
}

interface RespuestaPedidoApi {
  pedido: PedidoConfirmado;
}

interface RespuestaErrorApi {
  error?: unknown;
}

export interface EstadoPedidos {
  carrito: ItemCarrito[];
  estado: EstadoCarga;
  error: string | null;
  ultimoPedido: PedidoConfirmado | null;
}

const initialState: EstadoPedidos = {
  carrito: [],
  estado: 'inicial',
  error: null,
  ultimoPedido: null,
};

async function leerMensajeError(
  respuesta: Response,
  fallback: string,
): Promise<string> {
  try {
    const datos = (await respuesta.json()) as RespuestaErrorApi;
    if (typeof datos.error === 'string' && datos.error.trim().length > 0) {
      return datos.error;
    }
  } catch {
    // Respuesta no JSON.
  }
  return fallback;
}

export const confirmarPedido = createAsyncThunk<
  PedidoConfirmado,
  { token: string; items: Array<{ productoId: number; cantidad: number }> },
  { rejectValue: string }
>('pedidos/confirmar', async ({ token, items }, { rejectWithValue }) => {
  try {
    const respuesta = await fetch('/api/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ items }),
    });

    if (!respuesta.ok) {
      const fallback =
        respuesta.status === 409
          ? 'No hay stock suficiente para confirmar el pedido.'
          : 'No se pudo confirmar el pedido.';
      const mensaje = await leerMensajeError(respuesta, fallback);
      return rejectWithValue(mensaje);
    }

    const cuerpo = (await respuesta.json()) as RespuestaPedidoApi;
    return cuerpo.pedido;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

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
      if (
        cooperativaActual !== undefined &&
        cooperativaActual !== producto.cooperativaId
      ) {
        state.error =
          'Un pedido solo puede incluir productos de una misma cooperativa.';
        return;
      }

      state.error = null;
      state.ultimoPedido = null;

      const existente = state.carrito.find(
        (item) => item.productoId === producto.id,
      );
      if (existente) {
        existente.cantidad += 1;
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
      const item = state.carrito.find(
        (entrada) => entrada.productoId === productoId,
      );
      if (!item) {
        return;
      }

      if (!Number.isInteger(cantidad) || cantidad < 1) {
        return;
      }

      item.cantidad = cantidad;
      state.error = null;
    },

    quitarDelCarrito(state, action: PayloadAction<number>) {
      state.carrito = state.carrito.filter(
        (item) => item.productoId !== action.payload,
      );
      state.error = null;
    },

    limpiarPedidos(state) {
      state.carrito = [];
      state.estado = 'inicial';
      state.error = null;
      state.ultimoPedido = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(confirmarPedido.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(confirmarPedido.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.ultimoPedido = action.payload;
        state.carrito = [];
        state.error = null;
      })
      .addCase(confirmarPedido.rejected, (state, action) => {
        // Ante error (incluyendo 409 por falta de stock), se mantiene el carrito intacto.
        state.estado = 'error';
        state.error =
          action.payload ?? 'No se pudo confirmar el pedido.';
      });
  },
});

export const {
  agregarAlCarrito,
  actualizarCantidadCarrito,
  quitarDelCarrito,
  limpiarPedidos,
} = pedidosSlice.actions;
export const pedidosReducer = pedidosSlice.reducer;
