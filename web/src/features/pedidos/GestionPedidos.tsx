import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  cambiarEstadoPedido,
  listarPedidosGestion,
  type EstadoPedido,
} from './pedidosSlice';
import styles from './GestionPedidos.module.css';

const formatoPesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  recibido: 'Recibido',
  preparado: 'Preparado',
  entregado: 'Entregado',
};

function siguienteEstado(estado: EstadoPedido): EstadoPedido | null {
  if (estado === 'recibido') return 'preparado';
  if (estado === 'preparado') return 'entregado';
  return null;
}

function etiquetaAccion(estado: EstadoPedido): string | null {
  if (estado === 'recibido') return 'Marcar como preparado';
  if (estado === 'preparado') return 'Marcar como entregado';
  return null;
}

export function GestionPedidos() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const { gestion, estadoGestion, errorGestion, cambiandoEstadoId } =
    useAppSelector((state) => state.pedidos);
  const pedidos = gestion ?? [];

  useEffect(() => {
    if (token !== null) {
      void dispatch(listarPedidosGestion({ token }));
    }
  }, [dispatch, token]);

  const cargando = estadoGestion === 'cargando' && pedidos.length === 0;

  function manejarCambio(pedidoId: number, estado: EstadoPedido): void {
    if (token === null) return;
    const estadoNuevo = siguienteEstado(estado);
    if (estadoNuevo === null) return;
    void dispatch(cambiarEstadoPedido({ token, pedidoId, estado: estadoNuevo }));
  }

  return (
    <section className={styles.bloque} aria-labelledby="titulo-gestion-pedidos">
      <h3 id="titulo-gestion-pedidos" className={styles.tituloBloque}>
        Pedidos recibidos
      </h3>

      {errorGestion !== null && (
        <p role="alert" className={styles.alerta}>
          {errorGestion}
        </p>
      )}

      {cargando && (
        <p role="status" className={styles.estado}>
          Cargando pedidos...
        </p>
      )}

      {pedidos.length === 0 && !cargando ? (
        <p className={styles.vacio}>No hay pedidos para mostrar.</p>
      ) : (
        <ul className={styles.lista}>
          {pedidos.map((pedido) => {
            const accion = etiquetaAccion(pedido.estado);
            const cambiando = cambiandoEstadoId === pedido.id;

            return (
              <li key={pedido.id} className={styles.item}>
                <article className={styles.tarjeta}>
                  <div className={styles.encabezadoPedido}>
                    <h4 className={styles.nombre}>Pedido #{pedido.id}</h4>
                    <p className={styles.estadoPedido}>
                      Estado:{' '}
                      <strong>{ETIQUETAS_ESTADO[pedido.estado]}</strong>
                    </p>
                  </div>

                  <p className={styles.detalle}>
                    Comprador #{pedido.compradorId} · Total:{' '}
                    <strong>{formatoPesos.format(pedido.total)}</strong>
                  </p>

                  <ul className={styles.items}>
                    {pedido.items.map((item) => (
                      <li key={item.id} className={styles.itemDetalle}>
                        {item.cantidad} × {item.nombre}
                      </li>
                    ))}
                  </ul>

                  {accion !== null ? (
                    <button
                      type="button"
                      className={styles.botonAccion}
                      disabled={cambiando}
                      onClick={() => manejarCambio(pedido.id, pedido.estado)}
                    >
                      {cambiando ? 'Actualizando estado...' : accion}
                    </button>
                  ) : (
                    <p className={styles.entregado} role="status">
                      Pedido entregado.
                    </p>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
