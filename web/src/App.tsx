import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './hooks';
import { cerrarSesion, type RolUsuario } from './features/auth/authSlice';
import { LoginForm } from './features/auth/LoginForm';
import { PanelProductos } from './features/productos/PanelProductos';
import { CatalogoPedido } from './features/pedidos/CatalogoPedido';
import { GestionPedidos } from './features/pedidos/GestionPedidos';
import { limpiarPedidos } from './features/pedidos/pedidosSlice';
import { PanelVentas } from './features/ventas/PanelVentas';
import { limpiarVentas } from './features/ventas/ventasSlice';
import styles from './App.module.css';

interface VistaRol {
  rutaHash: string;
  titulo: string;
  descripcion: string;
}

const VISTAS_POR_ROL: Record<RolUsuario, VistaRol> = {
  cooperativa: {
    rutaHash: '#/cooperativa',
    titulo: 'Panel de Cooperativa',
    descripcion:
      'Administrá tu catálogo de productos con stock, pedidos recibidos y ventas.',
  },
  comprador: {
    rutaHash: '#/comprador',
    titulo: 'Catálogo de Comprador',
    descripcion:
      'Explorá los productos disponibles de las cooperativas y armá tu pedido.',
  },
};

export function App() {
  const dispatch = useAppDispatch();
  const nombre = useAppSelector((state) => state.app.nombre);
  const usuario = useAppSelector((state) => state.auth.usuario);

  useEffect(() => {
    const destino =
      usuario === null ? '#/login' : VISTAS_POR_ROL[usuario.rol].rutaHash;
    if (window.location.hash !== destino) {
      window.location.hash = destino;
    }
  }, [usuario]);

  const vistaActiva =
    usuario === null ? null : VISTAS_POR_ROL[usuario.rol];

  return (
    <main className={styles.contenedor}>
      <header className={styles.encabezado}>
        <h1 className={styles.titulo}>{nombre}</h1>
        <p className={styles.subtitulo}>
          Gestión de catálogo, stock y pedidos para cooperativas artesanales.
        </p>
      </header>

      {usuario === null || vistaActiva === null ? (
        <LoginForm />
      ) : (
        <>
          <section className={styles.panelSesion} aria-label="Sesión activa">
            <p role="status" className={styles.resumenSesion}>
              Sesión iniciada como <strong>{usuario.email}</strong> (rol:{' '}
              <strong>{usuario.rol}</strong>
              {usuario.cooperativaId !== null
                ? `, cooperativa #${usuario.cooperativaId}`
                : ''}
              ).
            </p>
            <button
              type="button"
              className={styles.botonSalir}
              onClick={() => {
                dispatch(limpiarPedidos());
                dispatch(limpiarVentas());
                dispatch(cerrarSesion());
              }}
            >
              Cerrar sesión
            </button>
          </section>

          <section
            className={styles.panelRol}
            aria-labelledby="titulo-vista-rol"
          >
            <h2 id="titulo-vista-rol" className={styles.tituloRol}>
              {vistaActiva.titulo}
            </h2>
            <p className={styles.descripcionRol}>{vistaActiva.descripcion}</p>
            {usuario.rol === 'cooperativa' && (
              <>
                <PanelProductos />
                <GestionPedidos />
                <PanelVentas />
              </>
            )}
            {usuario.rol === 'comprador' && <CatalogoPedido />}
          </section>
        </>
      )}
    </main>
  );
}
