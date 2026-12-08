import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { EstadoCarga } from '../auth/authSlice';

export interface Producto {
  id: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface DatosProductoForm {
  nombre: string;
  precio: number;
  stock: number;
}

interface RespuestaProductosApi {
  productos: Producto[];
  pagina: number;
  limite: number;
}

interface RespuestaProductoApi {
  producto: Producto;
}

interface RespuestaErrorApi {
  error?: unknown;
}

export interface EstadoProductos {
  estado: EstadoCarga;
  items: Producto[];
  error: string | null;
}

const initialState: EstadoProductos = {
  estado: 'inicial',
  items: [],
  error: null,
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

export const listarProductos = createAsyncThunk<
  Producto[],
  { token: string },
  { rejectValue: string }
>('productos/listar', async ({ token }, { rejectWithValue }) => {
  try {
    const respuesta = await fetch('/api/productos', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'No se pudieron cargar los productos.',
      );
      return rejectWithValue(mensaje);
    }

    const datos = (await respuesta.json()) as RespuestaProductosApi;
    return datos.productos;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

export const crearProducto = createAsyncThunk<
  Producto,
  { token: string; datos: DatosProductoForm },
  { rejectValue: string }
>('productos/crear', async ({ token, datos }, { rejectWithValue }) => {
  try {
    const respuesta = await fetch('/api/productos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(datos),
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'No se pudo crear el producto.',
      );
      return rejectWithValue(mensaje);
    }

    const cuerpo = (await respuesta.json()) as RespuestaProductoApi;
    return cuerpo.producto;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

export const actualizarProducto = createAsyncThunk<
  Producto,
  { token: string; id: number; datos: Partial<DatosProductoForm> },
  { rejectValue: string }
>('productos/actualizar', async ({ token, id, datos }, { rejectWithValue }) => {
  try {
    const respuesta = await fetch(`/api/productos/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(datos),
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'No se pudo actualizar el producto.',
      );
      return rejectWithValue(mensaje);
    }

    const cuerpo = (await respuesta.json()) as RespuestaProductoApi;
    return cuerpo.producto;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

export const eliminarProducto = createAsyncThunk<
  number,
  { token: string; id: number },
  { rejectValue: string }
>('productos/eliminar', async ({ token, id }, { rejectWithValue }) => {
  try {
    const respuesta = await fetch(`/api/productos/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'No se pudo eliminar el producto.',
      );
      return rejectWithValue(mensaje);
    }

    return id;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

const productosSlice = createSlice({
  name: 'productos',
  initialState,
  reducers: {
    limpiarProductos(state) {
      state.estado = 'inicial';
      state.items = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listarProductos.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(listarProductos.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.items = action.payload;
      })
      .addCase(listarProductos.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? 'Error al cargar productos.';
      })
      .addCase(crearProducto.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(crearProducto.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.items.push(action.payload);
      })
      .addCase(crearProducto.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? 'Error al crear producto.';
      })
      .addCase(actualizarProducto.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(actualizarProducto.fulfilled, (state, action) => {
        state.estado = 'listo';
        const indice = state.items.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (indice !== -1) {
          state.items[indice] = action.payload;
        }
      })
      .addCase(actualizarProducto.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? 'Error al actualizar producto.';
      })
      .addCase(eliminarProducto.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(eliminarProducto.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(eliminarProducto.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? 'Error al eliminar producto.';
      });
  },
});

export const { limpiarProductos } = productosSlice.actions;
export const productosReducer = productosSlice.reducer;
