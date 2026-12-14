import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { solicitarApi } from '../../api/cliente';
import type { EstadoCarga } from '../../dominio';
import { sesionExpirada } from '../auth/authSlice';

export interface Producto {
  id: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl: string | null;
}

export interface DatosProductoForm {
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl?: string | null;
}

interface RespuestaImagenApi {
  imagenUrl: string;
}

interface RespuestaProductosApi {
  productos: Producto[];
  pagina: number;
  limite: number;
}

interface RespuestaProductoApi {
  producto: Producto;
}

export interface EstadoProductos {
  estado: EstadoCarga;
  items: Producto[];
  error: string | null;
  codigoError: number | null;
  pagina: number;
  limite: number;
  haySiguiente: boolean;
  ultimaSolicitud: string | null;
  guardando: boolean;
  errorFormulario: string | null;
  codigoFormulario: number | null;
  eliminandoId: number | null;
  errorEliminacion: string | null;
  codigoEliminacion: number | null;
}

const initialState: EstadoProductos = {
  estado: 'inicial',
  items: [],
  error: null,
  codigoError: null,
  pagina: 1,
  limite: 20,
  haySiguiente: false,
  ultimaSolicitud: null,
  guardando: false,
  errorFormulario: null,
  codigoFormulario: null,
  eliminandoId: null,
  errorEliminacion: null,
  codigoEliminacion: null,
};

export const listarProductos = createAsyncThunk<
  RespuestaProductosApi,
  { token: string; pagina: number; limite: number; cooperativaId?: number; buscar?: string },
  { rejectValue: string }
>(
  'productos/listar',
  async (
    { token, pagina, limite, cooperativaId, buscar },
    { dispatch, rejectWithValue },
  ) => {
    const filtroCoop =
      cooperativaId !== undefined ? `&cooperativaId=${cooperativaId}` : '';
    const textoBuscar = buscar !== undefined ? buscar.trim() : '';
    const filtroBuscar =
      textoBuscar.length > 0
        ? `&buscar=${encodeURIComponent(textoBuscar)}`
        : '';
    const resultado = await solicitarApi<RespuestaProductosApi>(
      `/api/productos?pagina=${pagina}&limite=${limite}${filtroCoop}${filtroBuscar}`,
      { token },
    );

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(
      registrarCodigoErrorProductos({ alcance: 'listado', codigo: resultado.codigo }),
    );
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos;
});

export const subirImagenProducto = createAsyncThunk<
  string,
  { token: string; tipoMime: string; contenidoBase64: string },
  { rejectValue: string }
>(
  'productos/subirImagen',
  async ({ token, tipoMime, contenidoBase64 }, { dispatch, rejectWithValue }) => {
    const resultado = await solicitarApi<RespuestaImagenApi>('/api/productos/imagen', {
      metodo: 'POST',
      token,
      cuerpo: { tipoMime, contenidoBase64 },
    });

    if (!resultado.ok) {
      if (resultado.codigo === 401) {
        dispatch(sesionExpirada());
      }
      dispatch(
        registrarCodigoErrorProductos({ alcance: 'formulario', codigo: resultado.codigo }),
      );
      return rejectWithValue(resultado.mensaje);
    }

    return resultado.datos.imagenUrl;
  },
);

export const crearProducto = createAsyncThunk<
  Producto,
  { token: string; datos: DatosProductoForm },
  { rejectValue: string }
>('productos/crear', async ({ token, datos }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaProductoApi>('/api/productos', {
    metodo: 'POST',
    token,
    cuerpo: datos,
  });

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(
      registrarCodigoErrorProductos({ alcance: 'formulario', codigo: resultado.codigo }),
    );
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.producto;
});

export const actualizarProducto = createAsyncThunk<
  Producto,
  { token: string; id: number; datos: Partial<DatosProductoForm> },
  { rejectValue: string }
>('productos/actualizar', async ({ token, id, datos }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaProductoApi>(`/api/productos/${id}`, {
    metodo: 'PATCH',
    token,
    cuerpo: datos,
  });

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(
      registrarCodigoErrorProductos({ alcance: 'formulario', codigo: resultado.codigo }),
    );
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.producto;
});

export const eliminarProducto = createAsyncThunk<
  number,
  { token: string; id: number },
  { rejectValue: string }
>('productos/eliminar', async ({ token, id }, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<{ eliminado: boolean; id: number }>(
    `/api/productos/${id}`,
    { metodo: 'DELETE', token },
  );

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(
      registrarCodigoErrorProductos({ alcance: 'eliminacion', codigo: resultado.codigo }),
    );
    return rejectWithValue(resultado.mensaje);
  }

  return id;
});

export type AlcanceErrorProductos = 'listado' | 'formulario' | 'eliminacion';

const productosSlice = createSlice({
  name: 'productos',
  initialState,
  reducers: {
    limpiarProductos() {
      return initialState;
    },
    registrarCodigoErrorProductos(
      state,
      action: PayloadAction<{ alcance: AlcanceErrorProductos; codigo: number }>,
    ) {
      const { alcance, codigo } = action.payload;
      if (alcance === 'listado') {
        state.codigoError = codigo;
        return;
      }
      if (alcance === 'formulario') {
        state.codigoFormulario = codigo;
        return;
      }
      state.codigoEliminacion = codigo;
    },
    limpiarFormularioProducto(state) {
      state.errorFormulario = null;
      state.codigoFormulario = null;
    },
    limpiarEliminacionProducto(state) {
      state.errorEliminacion = null;
      state.codigoEliminacion = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listarProductos.pending, (state, action) => {
        state.estado = 'cargando';
        state.error = null;
        state.codigoError = null;
        state.ultimaSolicitud = action.meta.requestId;
      })
      .addCase(listarProductos.fulfilled, (state, action) => {
        if (state.ultimaSolicitud !== action.meta.requestId) {
          return;
        }
        state.estado = 'listo';
        state.items = action.payload.productos;
        state.pagina = action.payload.pagina;
        state.limite = action.payload.limite;
        state.haySiguiente = action.payload.productos.length === action.payload.limite;
      })
      .addCase(listarProductos.rejected, (state, action) => {
        if (state.ultimaSolicitud !== action.meta.requestId) {
          return;
        }
        state.estado = 'error';
        state.error = action.payload ?? 'Error al cargar productos.';
      })
      .addCase(crearProducto.pending, (state) => {
        state.guardando = true;
        state.errorFormulario = null;
        state.codigoFormulario = null;
      })
      .addCase(crearProducto.fulfilled, (state, action) => {
        state.guardando = false;
        state.items = [...state.items, action.payload];
      })
      .addCase(crearProducto.rejected, (state, action) => {
        state.guardando = false;
        state.errorFormulario = action.payload ?? 'Error al crear producto.';
      })
      .addCase(actualizarProducto.pending, (state) => {
        state.guardando = true;
        state.errorFormulario = null;
        state.codigoFormulario = null;
      })
      .addCase(actualizarProducto.fulfilled, (state, action) => {
        state.guardando = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(actualizarProducto.rejected, (state, action) => {
        state.guardando = false;
        state.errorFormulario = action.payload ?? 'Error al actualizar producto.';
      })
      .addCase(eliminarProducto.pending, (state, action) => {
        state.eliminandoId = action.meta.arg.id;
        state.errorEliminacion = null;
        state.codigoEliminacion = null;
      })
      .addCase(eliminarProducto.fulfilled, (state, action) => {
        state.eliminandoId = null;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(eliminarProducto.rejected, (state, action) => {
        state.eliminandoId = null;
        state.errorEliminacion = action.payload ?? 'Error al eliminar producto.';
      });
  },
});

export const {
  limpiarProductos,
  limpiarFormularioProducto,
  limpiarEliminacionProducto,
  registrarCodigoErrorProductos,
} = productosSlice.actions;

export const productosReducer = productosSlice.reducer;
