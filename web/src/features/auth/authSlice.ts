import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { solicitarApi } from '../../api/cliente';
import type { EstadoCarga, RolUsuario, UsuarioAutenticado } from '../../dominio';

export type { EstadoCarga, RolUsuario, UsuarioAutenticado };

export interface CredencialesLogin {
  email: string;
  password: string;
}

export interface DatosRegistro {
  email: string;
  password: string;
  rol: RolUsuario;
  nombreCooperativa?: string;
}

interface RespuestaLoginApi {
  token: string;
  usuario: UsuarioAutenticado;
}

interface RespuestaMeApi {
  usuario: UsuarioAutenticado;
}

export interface EstadoAuth {
  estado: EstadoCarga;
  token: string | null;
  usuario: UsuarioAutenticado | null;
  error: string | null;
  codigoError: number | null;
}

const initialState: EstadoAuth = {
  estado: 'inicial',
  token: null,
  usuario: null,
  error: null,
  codigoError: null,
};

export const iniciarSesion = createAsyncThunk<
  RespuestaLoginApi,
  CredencialesLogin,
  { rejectValue: string }
>('auth/iniciarSesion', async (credenciales, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaLoginApi>('/api/auth/login', {
    metodo: 'POST',
    cuerpo: credenciales,
  });

  if (!resultado.ok) {
    dispatch(registrarFallo({ mensaje: resultado.mensaje, codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos;
});

export const registrarUsuario = createAsyncThunk<
  RespuestaLoginApi,
  DatosRegistro,
  { rejectValue: string }
>('auth/registrarUsuario', async (datos, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaLoginApi>('/api/auth/registro', {
    metodo: 'POST',
    cuerpo: datos,
  });

  if (!resultado.ok) {
    dispatch(registrarFallo({ mensaje: resultado.mensaje, codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos;
});

export const obtenerSesionActual = createAsyncThunk<
  UsuarioAutenticado,
  string,
  { rejectValue: string }
>('auth/obtenerSesionActual', async (token, { dispatch, rejectWithValue }) => {
  const resultado = await solicitarApi<RespuestaMeApi>('/api/auth/me', { token });

  if (!resultado.ok) {
    dispatch(registrarFallo({ mensaje: resultado.mensaje, codigo: resultado.codigo }));
    return rejectWithValue(resultado.mensaje);
  }

  return resultado.datos.usuario;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    registrarFallo(state, action: PayloadAction<{ mensaje: string; codigo: number }>) {
      state.error = action.payload.mensaje;
      state.codigoError = action.payload.codigo;
    },
    restaurarToken(state, action: PayloadAction<string>) {
      state.estado = 'cargando';
      state.token = action.payload;
      state.error = null;
      state.codigoError = null;
    },
    sesionExpirada(state) {
      state.estado = 'error';
      state.token = null;
      state.usuario = null;
      state.error = 'Tu sesión expiró. Volvé a iniciar sesión.';
      state.codigoError = 401;
    },
    cerrarSesion(state) {
      state.estado = 'inicial';
      state.token = null;
      state.usuario = null;
      state.error = null;
      state.codigoError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(iniciarSesion.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
        state.codigoError = null;
      })
      .addCase(iniciarSesion.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.token = action.payload.token;
        state.usuario = action.payload.usuario;
        state.error = null;
        state.codigoError = null;
      })
      .addCase(iniciarSesion.rejected, (state, action) => {
        state.estado = 'error';
        state.token = null;
        state.usuario = null;
        state.error = action.payload ?? 'Ocurrió un error inesperado al iniciar sesión.';
      })
      .addCase(registrarUsuario.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
        state.codigoError = null;
      })
      .addCase(registrarUsuario.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.token = action.payload.token;
        state.usuario = action.payload.usuario;
        state.error = null;
        state.codigoError = null;
      })
      .addCase(registrarUsuario.rejected, (state, action) => {
        state.estado = 'error';
        state.token = null;
        state.usuario = null;
        state.error = action.payload ?? 'No se pudo crear la cuenta.';
      })
      .addCase(obtenerSesionActual.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
        state.codigoError = null;
      })
      .addCase(obtenerSesionActual.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.usuario = action.payload;
        state.error = null;
        state.codigoError = null;
      })
      .addCase(obtenerSesionActual.rejected, (state, action) => {
        state.estado = 'error';
        state.token = null;
        state.usuario = null;
        state.error = action.payload ?? 'No se pudo validar la sesión actual.';
      });
  },
});

export const { registrarFallo, restaurarToken, sesionExpirada, cerrarSesion } =
  authSlice.actions;

export const authReducer = authSlice.reducer;
