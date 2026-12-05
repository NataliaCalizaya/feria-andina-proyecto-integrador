import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export type RolUsuario = 'cooperativa' | 'comprador';
export type EstadoCarga = 'inicial' | 'cargando' | 'listo' | 'error';

export interface UsuarioAutenticado {
  id: number;
  email: string;
  rol: RolUsuario;
  cooperativaId: number | null;
}

export interface CredencialesLogin {
  email: string;
  password: string;
}

interface RespuestaLoginApi {
  token: string;
  usuario: UsuarioAutenticado;
}

interface RespuestaMeApi {
  usuario: UsuarioAutenticado;
}

interface RespuestaErrorApi {
  error?: unknown;
}

export interface EstadoAuth {
  estado: EstadoCarga;
  token: string | null;
  usuario: UsuarioAutenticado | null;
  error: string | null;
}

const initialState: EstadoAuth = {
  estado: 'inicial',
  token: null,
  usuario: null,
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
    // Si la respuesta no es JSON válido, se usa el mensaje por defecto.
  }
  return fallback;
}

export const iniciarSesion = createAsyncThunk<
  RespuestaLoginApi,
  CredencialesLogin,
  { rejectValue: string }
>('auth/iniciarSesion', async (credenciales, { rejectWithValue }) => {
  try {
    const respuesta = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credenciales),
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'No se pudo iniciar sesión. Verificá tus credenciales.',
      );
      return rejectWithValue(mensaje);
    }

    const datos = (await respuesta.json()) as RespuestaLoginApi;
    return datos;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor de Feria Andina.');
  }
});

export const obtenerSesionActual = createAsyncThunk<
  UsuarioAutenticado,
  string,
  { rejectValue: string }
>('auth/obtenerSesionActual', async (token, { rejectWithValue }) => {
  try {
    const respuesta = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!respuesta.ok) {
      const mensaje = await leerMensajeError(
        respuesta,
        'Tu sesión expiró. Volvé a iniciar sesión.',
      );
      return rejectWithValue(mensaje);
    }

    const datos = (await respuesta.json()) as RespuestaMeApi;
    return datos.usuario;
  } catch {
    return rejectWithValue('No se pudo verificar la sesión actual.');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    cerrarSesion(state) {
      state.estado = 'inicial';
      state.token = null;
      state.usuario = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(iniciarSesion.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(iniciarSesion.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.token = action.payload.token;
        state.usuario = action.payload.usuario;
        state.error = null;
      })
      .addCase(iniciarSesion.rejected, (state, action) => {
        state.estado = 'error';
        state.token = null;
        state.usuario = null;
        state.error =
          action.payload ?? 'Ocurrió un error inesperado al iniciar sesión.';
      })
      .addCase(obtenerSesionActual.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(obtenerSesionActual.fulfilled, (state, action) => {
        state.estado = 'listo';
        state.usuario = action.payload;
        state.error = null;
      })
      .addCase(obtenerSesionActual.rejected, (state, action) => {
        state.estado = 'error';
        state.token = null;
        state.usuario = null;
        state.error =
          action.payload ?? 'No se pudo validar la sesión actual.';
      });
  },
});

export const { cerrarSesion } = authSlice.actions;
export const authReducer = authSlice.reducer;
