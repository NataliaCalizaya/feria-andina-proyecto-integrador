import { useAppDispatch, useAppSelector } from './hooks';
import { cerrarSesion } from './features/auth/authSlice';
import { LoginForm } from './features/auth/LoginForm';
import { PanelProductos } from './features/productos/PanelProductos';
import styles from './App.module.css';

export function App() {
  const dispatch = useAppDispatch();
  const nombre = useAppSelector((state) => state.app.nombre);
  const usuario = useAppSelector((state) => state.auth.usuario);

  return (
    <main className={styles.contenedor}>
      <header className={styles.encabezado}>
        <h1 className={styles.titulo}>{nombre}</h1>
        <p className={styles.subtitulo}>
          Gestión de catálogo, stock y pedidos para cooperativas artesanales.
        </p>
      </header>

      {usuario === null ? (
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
              onClick={() => dispatch(cerrarSesion())}
            >
              Cerrar sesión
            </button>
          </section>

          {usuario.rol === 'cooperativa' && <PanelProductos />}
        </>
      )}
    </main>
  );
}
