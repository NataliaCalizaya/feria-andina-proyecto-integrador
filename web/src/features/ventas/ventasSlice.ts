import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { EstadoCarga } from '../auth/authSlice';

export interface VentaPorProducto {
  productoId: number;
  nombre: string;
  unidadesVendidas: number;
  montoTotal: number;
}

export interface VentaPorMes {
  mes: string;
  pedidosEntregados: number;
  unidadesVendidas: number;
  montoTotal: number;
}

export interface ResumenVentas {
  mesFiltro: string | null;
  totalUnidades: number;
  totalMonto: number;
  porProducto: VentaPorProducto[];
  porMes: VentaPorMes[];
}

interface RespuestaResumenVentasApi {
  resumen: ResumenVentas;
}

interface RespuestaErrorApi {
  error?: unknown;
}

export interface EstadoVentas {
  estado: EstadoCarga;
  resumen: ResumenVentas | null;
  error: string | null;
}

const initialState: EstadoVentas = {
  estado: 'inicial',
  resumen: null,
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

export const obtenerResumenVentas = createAsyncThunk<
  ResumenVentas,
  { token: string; mes?: string },
  { rejectValue: string }
>('ventas/obtenerResumen', async ({ token, mes }, { rejectWithValue }) => {
  try {
    const query =
      mes !== undefined && mes.trim().length > 0
        ? `?mes=${encodeURIComponent(mes.trim())}`
        : '';
    const respuesta = await fetch(`/api/ventas/resumen${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'No se pudo cargar el panel de ventas.',
      );
      return rejectWithValue(mensaje);
    }

    const cuerpo = (await respuesta.json()) as RespuestaResumenVentasApi;
    return cuerpo.resumen;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

const ventasSlice = createSlice({
  name: 'ventas',
  initialState,
  reducers: {
    limpiarVentas(state) {
      state.estado = 'inicial';
      state.resumen = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(obtenerResumenVentas.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(obtenerResumenVentas.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.resumen = action.payload;
        state.error = null;
      })
      .addCase(obtenerResumenVentas.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? 'Error al cargar el panel de ventas.';
      });
  },
});

export const { limpiarVentas } = ventasSlice.actions;
export const ventasReducer = ventasSlice.reducer;
