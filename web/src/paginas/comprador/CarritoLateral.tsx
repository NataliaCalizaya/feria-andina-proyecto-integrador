import { useId } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  actualizarCantidadCarrito,
  confirmarPedido,
  limpiarErroresCarrito,
  quitarDelCarrito,
} from '../../features/pedidos/pedidosSlice';
import { listarProductos } from '../../features/productos/productosSlice';
import { Boton } from '../../componentes/Boton';
import { EstadoVacio } from '../../componentes/EstadoVacio';
import { MensajeError } from '../../componentes/MensajeError';
import { formatearMoneda } from '../../utilidades/formato';
import { useDialogo } from '../../utilidades/useDialogo';
import estilos from './CarritoLateral.module.css';

export interface CarritoLateralProps {
  abierto: boolean;
  token: string;
  onCerrar: () => void;
}

export function CarritoLateral({ abierto, token, onCerrar }: CarritoLateralProps) {
  const dispatch = useAppDispatch();
  const { carrito, estado, error, codigoError, ultimoPedido } = useAppSelector(
    (state) => state.pedidos,
  );
  const { pagina, limite } = useAppSelector((state) => state.productos);
  const idTitulo = useId();

  const enviando = estado === 'cargando';
  const contenedor = useDialogo(abierto, onCerrar, !enviando);

  const total = carrito.reduce(
    (acumulado, item) => acumulado + item.precio * item.cantidad,
    0,
  );

  async function manejarConfirmacion(): Promise<void> {
    if (carrito.length === 0 || enviando) {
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
      void dispatch(listarProductos({ token, pagina, limite }));
    }
  }

  if (!abierto) {
    return null;
  }

  return (
    <div
      className={estilos.overlay}
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !enviando) {
          onCerrar();
        }
      }}
    >
      <aside
        ref={contenedor}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className={estilos.panel}
      >
        <header className={estilos.encabezado}>
          <h2 id={idTitulo} className={estilos.titulo}>
            Tu <em>pedido</em>
          </h2>
          <button
            type="button"
            className={estilos.cerrar}
            onClick={onCerrar}
            disabled={enviando}
          >
            Cerrar
          </button>
        </header>

        <div className={estilos.cuerpo}>
          {error !== null && (
            <MensajeError
              variante={codigoError === 409 ? 'conflicto' : 'error'}
              mensaje={error}
            >
              {codigoError === 409 && (
                <Boton
                  variante="secundario"
                  tamano="compacto"
                  onClick={() => dispatch(limpiarErroresCarrito())}
                >
                  Revisar cantidades
                </Boton>
              )}
            </MensajeError>
          )}

          {ultimoPedido !== null && carrito.length === 0 && (
            <p role="status" className={estilos.confirmacion}>
              Pedido #{ultimoPedido.id} confirmado (estado: {ultimoPedido.estado}) por{' '}
              {formatearMoneda(ultimoPedido.total)}.
            </p>
          )}

          {carrito.length === 0 ? (
            <EstadoVacio
              titulo="Tu carrito está vacío"
              descripcion="Agregá piezas del catálogo para armar tu pedido. Podés combinar productos de una misma cooperativa."
              accion={
                <Boton variante="secundario" onClick={onCerrar}>
                  Ver catálogo
                </Boton>
              }
            />
          ) : (
            <>
              <ul className={estilos.lista}>
                {carrito.map((item) => (
                  <li key={item.productoId} className={estilos.item}>
                    <div className={estilos.info}>
                      <h3 className={estilos.nombre}>{item.nombre}</h3>
                      <p className={estilos.detalle}>
                        {formatearMoneda(item.precio)} c/u · Subtotal:{' '}
                        <strong>{formatearMoneda(item.precio * item.cantidad)}</strong>
                      </p>
                    </div>

                    <div className={estilos.controles}>
                      <label
                        htmlFor={`cantidad-producto-${item.productoId}`}
                        className={estilos.etiqueta}
                      >
                        Cantidad de {item.nombre}
                      </label>
                      <input
                        id={`cantidad-producto-${item.productoId}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        className={estilos.entrada}
                        value={item.cantidad}
                        disabled={enviando}
                        onChange={(evento) => {
                          const nuevaCantidad = Number(evento.target.value);
                          if (Number.isInteger(nuevaCantidad) && nuevaCantidad >= 1) {
                            dispatch(
                              actualizarCantidadCarrito({
                                productoId: item.productoId,
                                cantidad: nuevaCantidad,
                              }),
                            );
                          }
                        }}
                      />
                      <button
                        type="button"
                        className={estilos.quitar}
                        disabled={enviando}
                        onClick={() => dispatch(quitarDelCarrito(item.productoId))}
                      >
                        Quitar {item.nombre}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className={estilos.pie}>
                <p className={estilos.total}>
                  Total del pedido: <strong>{formatearMoneda(total)}</strong>
                </p>
                <Boton
                  variante="primario"
                  onClick={() => void manejarConfirmacion()}
                  cargando={enviando}
                  textoCargando="Confirmando pedido..."
                  anchoCompleto
                >
                  Confirmar pedido
                </Boton>
                <p className={estilos.nota}>
                  Revisá las cantidades antes de confirmar: el stock se descuenta al
                  confirmar.
                </p>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
