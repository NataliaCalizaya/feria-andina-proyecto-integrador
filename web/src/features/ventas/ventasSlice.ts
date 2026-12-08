import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { solicitarApi } from '../../api/cliente';
import type { EstadoCarga } from '../../dominio';
import { sesionExpirada } from '../auth/authSlice';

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

export interface EstadoVentas {
  estado: EstadoCarga;
  resumen: ResumenVentas | null;
  error: string | null;
  codigoError: number | null;
  ultimaSolicitud: string | null;
}

const initialState: EstadoVentas = {
  estado: 'inicial',
  resumen: null,
  error: null,
  codigoError: null,
  ultimaSolicitud: null,
};

export const obtenerResumenVentas = createAsyncThunk<
  ResumenVentas,
  { token: string; mes?: string },
  { rejectValue: string }
>('ventas/obtenerResumen', async ({ token, mes }, { dispatch, rejectWithValue }) => {
  const limpio = mes?.trim() ?? '';
  const consulta = limpio.length > 0 ? `?mes=${encodeURIComponent(limpio)}` : '';

  const resultado = await solicitarApi<RespuestaResumenVentasApi>(
    `/api/ventas/resumen${consulta}`,
    { token },
  );

  if (!resultado.ok) {
    if (resultado.codigo === 401) {
      dispatch(sesionExpirada());
    }
    dispatch(registrarCodigoErrorVentas(resultado.codigo));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.resumen;
});

const ventasSlice = createSlice({
  name: 'ventas',
  initialState,
  reducers: {
    limpiarVentas() {
      return initialState;
    },
    registrarCodigoErrorVentas(state, action: PayloadAction<number>) {
      state.codigoError = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(obtenerResumenVentas.pending, (state, action) => {
        state.estado = 'cargando';
        state.error = null;
        state.codigoError = null;
        state.ultimaSolicitud = action.meta.requestId;
      })
      .addCase(obtenerResumenVentas.fulfilled, (state, action) => {
        if (state.ultimaSolicitud !== action.meta.requestId) {
          return;
        }
        state.estado = 'listo';
        state.resumen = action.payload;
        state.error = null;
      })
      .addCase(obtenerResumenVentas.rejected, (state, action) => {
        if (state.ultimaSolicitud !== action.meta.requestId) {
          return;
        }
        state.estado = 'error';
        state.error = action.payload ?? 'Error al cargar el panel de ventas.';
      });
  },
});

export const { limpiarVentas, registrarCodigoErrorVentas } = ventasSlice.actions;

export const ventasReducer = ventasSlice.reducer;
