import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { listarProductos } from '../productos/productosSlice';
import {
  actualizarCantidadCarrito,
  agregarAlCarrito,
  confirmarPedido,
  quitarDelCarrito,
} from './pedidosSlice';
import styles from './CatalogoPedido.module.css';

const formatoPesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function CatalogoPedido() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const {
    items: productos,
    estado: estadoProductos,
    error: errorProductos,
  } = useAppSelector((state) => state.productos);
  const {
    carrito,
    estado: estadoPedido,
    error: errorPedido,
    ultimoPedido,
  } = useAppSelector((state) => state.pedidos);

  useEffect(() => {
    if (token !== null) {
      void dispatch(listarProductos({ token }));
    }
  }, [dispatch, token]);

  const cargandoProductos = estadoProductos === 'cargando';
  const enviandoPedido = estadoPedido === 'cargando';
  const totalPedido = carrito.reduce(
    (acumulado, item) => acumulado + item.precio * item.cantidad,
    0,
  );

  async function manejarConfirmacion(): Promise<void> {
    if (token === null || carrito.length === 0) {
      return;
    }

    const resultado = await dispatch(
      confirmarPedido({
        token,
        items: carrito.map((item) => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
        })),
      }),
    );

    if (confirmarPedido.fulfilled.match(resultado)) {
      void dispatch(listarProductos({ token }));
    }
  }

  return (
    <div className={styles.contenedor}>
      <section
        className={styles.bloque}
        aria-labelledby="titulo-catalogo-disponible"
      >
        <h3 id="titulo-catalogo-disponible" className={styles.tituloBloque}>
          Productos disponibles
        </h3>

        {errorProductos !== null && (
          <p role="alert" className={styles.alerta}>
            {errorProductos}
          </p>
        )}

        {cargandoProductos && (
          <p role="status" className={styles.estado}>
            Cargando catálogo...
          </p>
        )}

        {productos.length === 0 && !cargandoProductos ? (
          <p className={styles.vacio}>No hay productos disponibles por ahora.</p>
        ) : (
          <ul className={styles.lista}>
            {productos.map((producto) => (
              <li key={producto.id} className={styles.item}>
                <article className={styles.tarjeta}>
                  <div className={styles.info}>
                    <h4 className={styles.nombre}>{producto.nombre}</h4>
                    <p className={styles.detalle}>
                      {formatoPesos.format(producto.precio)} ·{' '}
                      {producto.stock === 0 ? (
                        <strong className={styles.sinStock}>Sin stock</strong>
                      ) : (
                        <span>Stock: {producto.stock}</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.botonPrimario}
                    disabled={producto.stock === 0 || enviandoPedido}
                    onClick={() => dispatch(agregarAlCarrito(producto))}
                  >
                    Agregar {producto.nombre}
                  </button>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className={styles.bloque}
        aria-labelledby="titulo-resumen-pedido"
      >
        <h3 id="titulo-resumen-pedido" className={styles.tituloBloque}>
          Tu pedido
        </h3>

        {errorPedido !== null && (
          <p role="alert" className={styles.alerta}>
            {errorPedido}
          </p>
        )}

        {ultimoPedido !== null && (
          <p role="status" className={styles.confirmacion}>
            Pedido #{ultimoPedido.id} confirmado (estado: {ultimoPedido.estado})
            por {formatoPesos.format(ultimoPedido.total)}.
          </p>
        )}

        {carrito.length === 0 ? (
          <p className={styles.vacio}>
            Seleccioná productos del catálogo para armar tu pedido.
          </p>
        ) : (
          <>
            <ul className={styles.lista}>
              {carrito.map((item) => (
                <li key={item.productoId} className={styles.item}>
                  <article className={styles.tarjetaCarrito}>
                    <div className={styles.info}>
                      <h4 className={styles.nombre}>{item.nombre}</h4>
                      <p className={styles.detalle}>
                        {formatoPesos.format(item.precio)} c/u · Subtotal:{' '}
                        <strong>
                          {formatoPesos.format(item.precio * item.cantidad)}
                        </strong>
                      </p>
                    </div>

                    <div className={styles.controlesCantidad}>
                      <label
                        htmlFor={`cantidad-producto-${item.productoId}`}
                        className={styles.etiqueta}
                      >
                        Cantidad de {item.nombre}
                      </label>
                      <input
                        id={`cantidad-producto-${item.productoId}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        className={styles.entrada}
                        value={item.cantidad}
                        disabled={enviandoPedido}
                        onChange={(evento) => {
                          const nuevaCantidad = Number(evento.target.value);
                          if (
                            Number.isInteger(nuevaCantidad) &&
                            nuevaCantidad >= 1
                          ) {
                            dispatch(
                              actualizarCantidadCarrito({
                                productoId: item.productoId,
                                cantidad: nuevaCantidad,
                              }),
                            );
                          }
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className={styles.botonSecundario}
                      disabled={enviandoPedido}
                      onClick={() => dispatch(quitarDelCarrito(item.productoId))}
                    >
                      Quitar {item.nombre}
                    </button>
                  </article>
                </li>
              ))}
            </ul>

            <p className={styles.total}>
              Total del pedido:{' '}
              <strong>{formatoPesos.format(totalPedido)}</strong>
            </p>

            <button
              type="button"
              className={styles.botonConfirmar}
              disabled={enviandoPedido}
              onClick={() => void manejarConfirmacion()}
            >
              {enviandoPedido ? 'Confirmando pedido...' : 'Confirmar pedido'}
            </button>
          </>
        )}
      </section>
    </div>
  );
}
