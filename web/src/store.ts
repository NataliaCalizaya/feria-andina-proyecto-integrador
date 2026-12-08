import { configureStore, createSlice } from '@reduxjs/toolkit';
import { authReducer } from './features/auth/authSlice';
import { productosReducer } from './features/productos/productosSlice';
import { pedidosReducer } from './features/pedidos/pedidosSlice';
import { ventasReducer } from './features/ventas/ventasSlice';

interface EstadoApp {
  nombre: string;
}

const initialState: EstadoApp = {
  nombre: 'Feria Andina',
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {},
});

export function crearStore() {
  return configureStore({
    reducer: {
      app: appSlice.reducer,
      auth: authReducer,
      productos: productosReducer,
      pedidos: pedidosReducer,
      ventas: ventasReducer,
    },
  });
}

export const store = crearStore();

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
