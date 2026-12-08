import { useEffect, useRef, useState, type ReactElement } from 'react';
import { borrarToken, guardarToken, leerToken } from './api/sesion';
import { Boton } from './componentes/Boton';
import { EstadoVacio } from './componentes/EstadoVacio';
import { Layout } from './componentes/Layout';
import { RutaProtegida } from './componentes/RutaProtegida';
import { SesionSinCooperativa } from './componentes/SesionSinCooperativa';
import {
  cerrarSesion,
  obtenerSesionActual,
  restaurarToken,
} from './features/auth/authSlice';
import { limpiarProductos } from './features/productos/productosSlice';
import { limpiarPedidos } from './features/pedidos/pedidosSlice';
import { limpiarVentas } from './features/ventas/ventasSlice';
import { useAppDispatch, useAppSelector } from './hooks';
import {
  hashDeVista,
  parsearHash,
  resolverVista,
  useRuta,
  type Vista,
} from './navegacion';
import { Login } from './paginas/Login';
import { Catalogo } from './paginas/comprador/Catalogo';
import { CarritoLateral } from './paginas/comprador/CarritoLateral';
import { DetallePedido } from './paginas/pedidos/DetallePedido';
import { ListaPedidos } from './paginas/pedidos/ListaPedidos';
import { InicioCooperativa } from './paginas/cooperativa/InicioCooperativa';
import { Productos } from './paginas/cooperativa/Productos';
import { Ventas } from './paginas/cooperativa/Ventas';
import './estilos/tokens.module.css';
import './estilos/base.module.css';

function pareceErrorSinCooperativa(mensaje: string | null): boolean {
  if (mensaje === null) {
    return false;
  }
  const texto = mensaje.toLowerCase();
  const mencionaCooperativa = texto.includes('cooperativa');
  const mencionaAsociacion =
    texto.includes('asociad') ||
    texto.includes('asignad') ||
    texto.includes('sin cooperativa') ||
    texto.includes('no tiene');
  return mencionaCooperativa && mencionaAsociacion;
}

function PantallaNoEncontrada({ destino }: { destino: string }) {
  return (
    <EstadoVacio
      titulo="No encontramos esta página"
      descripcion="La dirección que abriste no existe o cambió de lugar."
      accion={
        <Boton variante="secundario" onClick={() => window.location.assign(destino)}>
          Volver al inicio
        </Boton>
      }
    />
  );
}

export function App() {
  const dispatch = useAppDispatch();
  const ruta = useRuta();
  const usuario = useAppSelector((state) => state.auth.usuario);
  const token = useAppSelector((state) => state.auth.token);
  const estadoAuth = useAppSelector((state) => state.auth.estado);
  const codigoAuth = useAppSelector((state) => state.auth.codigoError);

  const productosError = useAppSelector((state) => state.productos.error);
  const pedidosError = useAppSelector((state) => state.pedidos.errorLista);
  const detalleError = useAppSelector((state) => state.pedidos.errorDetalle);
  const ventasError = useAppSelector((state) => state.ventas.error);
  const carrito = useAppSelector((state) => state.pedidos.carrito);

  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const restauracionIniciada = useRef(false);
  const tokenInicial = useRef<string | null>(leerToken());

  // Restaura la sesión guardada una sola vez al iniciar la aplicación.
  useEffect(() => {
    if (restauracionIniciada.current) {
      return;
    }
    restauracionIniciada.current = true;

    const tokenGuardado = tokenInicial.current;
    if (tokenGuardado !== null) {
      dispatch(restaurarToken(tokenGuardado));
      void dispatch(obtenerSesionActual(tokenGuardado));
    }
  }, [dispatch]);

  // Persiste el token mientras la sesión esté activa.
  useEffect(() => {
    if (token !== null && usuario !== null) {
      guardarToken(token);
    }
  }, [token, usuario]);

  // Ante un 401 se limpia el token local y se vuelve al login.
  useEffect(() => {
    if (codigoAuth === 401) {
      borrarToken();
      if (window.location.hash !== '#/login') {
        window.location.hash = '#/login';
      }
    }
  }, [codigoAuth]);

  // Al iniciar sesión, resuelve la vista permitida para el rol y sincroniza el hash.
  useEffect(() => {
    if (usuario === null) {
      return;
    }

    const actual = parsearHash(window.location.hash);
    const resuelta = resolverVista(actual, usuario);
    if (hashDeVista(actual) !== hashDeVista(resuelta)) {
      window.location.hash = hashDeVista(resuelta);
    }
  }, [usuario]);

  // Al cambiar de sección, el carrito lateral se cierra.
  useEffect(() => {
    setCarritoAbierto(false);
  }, [ruta.nombre]);

  function manejarCerrarSesion(): void {
    borrarToken();
    dispatch(limpiarProductos());
    dispatch(limpiarPedidos());
    dispatch(limpiarVentas());
    dispatch(cerrarSesion());
    setCarritoAbierto(false);
    window.location.hash = '#/login';
  }

  function manejarReintentarSinCooperativa(): void {
    if (token !== null) {
      void dispatch(obtenerSesionActual(token));
      return;
    }
    manejarCerrarSesion();
  }

  const restaurando = estadoAuth === 'cargando' && usuario === null && token !== null;

  const sinCooperativa =
    usuario !== null &&
    usuario.rol === 'cooperativa' &&
    (usuario.cooperativaId === null ||
      pareceErrorSinCooperativa(productosError) ||
      pareceErrorSinCooperativa(pedidosError) ||
      pareceErrorSinCooperativa(detalleError) ||
      pareceErrorSinCooperativa(ventasError));

  const vista = resolverVista(ruta, usuario);
  const cantidadCarrito = carrito.reduce((total, item) => total + item.cantidad, 0);
  const destinoInicio =
    usuario === null ? '#/login' : usuario.rol === 'cooperativa' ? '#/cooperativa' : '#/comprador';

  function renderizarVista(): ReactElement {
    if (restaurando) {
      return (
        <EstadoVacio
          titulo="Restaurando tu sesión"
          descripcion="Estamos validando tus credenciales guardadas. Un momento..."
        />
      );
    }

    if (usuario === null || token === null) {
      return <Login />;
    }

    if (sinCooperativa) {
      return (
        <SesionSinCooperativa
          onReintentar={manejarReintentarSinCooperativa}
          onCerrarSesion={manejarCerrarSesion}
        />
      );
    }

    const destinoNoEncontrada = destinoInicio;

    switch (vista.nombre) {
      case 'comprador-catalogo':
        return (
          <RutaProtegida usuario={usuario} rol="comprador">
            <Catalogo token={token} onAbrirCarrito={() => setCarritoAbierto(true)} />
          </RutaProtegida>
        );
      case 'comprador-pedidos':
        return (
          <RutaProtegida usuario={usuario} rol="comprador">
            <ListaPedidos token={token} rol="comprador" />
          </RutaProtegida>
        );
      case 'comprador-pedido':
        return (
          <RutaProtegida usuario={usuario} rol="comprador">
            <DetallePedido token={token} pedidoId={vista.id} rol="comprador" />
          </RutaProtegida>
        );
      case 'cooperativa-inicio':
        return (
          <RutaProtegida usuario={usuario} rol="cooperativa">
            <InicioCooperativa usuario={usuario} />
          </RutaProtegida>
        );
      case 'cooperativa-productos':
        return (
          <RutaProtegida usuario={usuario} rol="cooperativa">
            <Productos token={token} />
          </RutaProtegida>
        );
      case 'cooperativa-pedidos':
        return (
          <RutaProtegida usuario={usuario} rol="cooperativa">
            <ListaPedidos token={token} rol="cooperativa" />
          </RutaProtegida>
        );
      case 'cooperativa-pedido':
        return (
          <RutaProtegida usuario={usuario} rol="cooperativa">
            <DetallePedido token={token} pedidoId={vista.id} rol="cooperativa" />
          </RutaProtegida>
        );
      case 'cooperativa-ventas':
        return (
          <RutaProtegida usuario={usuario} rol="cooperativa">
            <Ventas token={token} />
          </RutaProtegida>
        );
      default:
        return <PantallaNoEncontrada destino={destinoNoEncontrada} />;
    }
  }

  const vistaVisible: Vista = usuario === null ? { nombre: 'login' } : vista;

  return (
    <>
      <Layout
        usuario={usuario}
        vista={vistaVisible}
        cantidadCarrito={cantidadCarrito}
        onAbrirCarrito={() => setCarritoAbierto(true)}
        onCerrarSesion={manejarCerrarSesion}
      >
        {renderizarVista()}
      </Layout>

      {usuario !== null && usuario.rol === 'comprador' && token !== null && (
        <CarritoLateral
          abierto={carritoAbierto}
          token={token}
          onCerrar={() => setCarritoAbierto(false)}
        />
      )}
    </>
  );
}
