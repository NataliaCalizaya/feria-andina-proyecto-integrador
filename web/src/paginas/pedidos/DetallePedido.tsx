import { useEffect } from 'react';
import { Boton } from '../../componentes/Boton';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
import { MensajeError, varianteDesdeCodigo } from '../../componentes/MensajeError';
import { Tabla, type ColumnaTabla } from '../../componentes/Tabla';
import { Tarjeta } from '../../componentes/Tarjeta';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  cambiarEstadoPedido,
  obtenerPedido,
  type ItemPedido,
} from '../../features/pedidos/pedidosSlice';
import type { RolUsuario } from '../../dominio';
import {
  etiquetaAccionEstado,
  etiquetaEstadoPedido,
  siguienteEstadoPedido,
  varianteEstadoPedido,
} from '../../utilidades/estados';
import { formatearFecha, formatearMoneda } from '../../utilidades/formato';
import estilos from './DetallePedido.module.css';

export interface DetallePedidoProps {
  token: string;
  pedidoId: number;
  rol: RolUsuario;
}

const COLUMNAS_ITEMS: Array<ColumnaTabla<ItemPedido>> = [
  { clave: 'producto', encabezado: 'Producto', render: (item) => item.nombre },
  {
    clave: 'cantidad',
    encabezado: 'Cantidad',
    numerica: true,
    render: (item) => item.cantidad,
  },
  {
    clave: 'unitario',
    encabezado: 'Precio unitario',
    numerica: true,
    render: (item) => formatearMoneda(item.precioUnitario),
  },
  {
    clave: 'subtotal',
    encabezado: 'Subtotal',
    numerica: true,
    render: (item) => formatearMoneda(item.subtotal),
  },
];

export function DetallePedido({ token, pedidoId, rol }: DetallePedidoProps) {
  const dispatch = useAppDispatch();
  const {
    detalle,
    estadoDetalle,
    errorDetalle,
    codigoDetalle,
    cambiandoEstadoId,
    errorCambioEstado,
    codigoCambioEstado,
  } = useAppSelector((state) => state.pedidos);

  const esCooperativa = rol === 'cooperativa';
  const volverA = esCooperativa ? '#/cooperativa/pedidos' : '#/comprador/pedidos';

  useEffect(() => {
    void dispatch(obtenerPedido({ token, id: pedidoId }));
  }, [dispatch, token, pedidoId]);

  // Si el cambio de estado devuelve 409, se refresca el pedido con el estado real.
  useEffect(() => {
    if (codigoCambioEstado === 409) {
      void dispatch(obtenerPedido({ token, id: pedidoId }));
    }
  }, [codigoCambioEstado, dispatch, token, pedidoId]);

  const cargando = estadoDetalle === 'cargando';

  const siguiente = detalle !== null ? siguienteEstadoPedido(detalle.estado) : null;
  const accion = detalle !== null ? etiquetaAccionEstado(detalle.estado) : null;

  function avanzarEstado(): void {
    if (detalle === null || siguiente === null) {
      return;
    }
    void dispatch(
      cambiarEstadoPedido({ token, pedidoId: detalle.id, estado: siguiente }),
    );
  }

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-detalle-pedido">
      <a className={estilos.volver} href={volverA}>
        ← Volver a {esCooperativa ? 'pedidos recibidos' : 'mis pedidos'}
      </a>

      <h1 id="titulo-detalle-pedido" className={estilos.titulo}>
        Pedido <em>#{pedidoId}</em>
      </h1>

      {cargando && <EstadoCarga mensaje="Cargando pedido..." />}

      {!cargando && codigoDetalle === 404 && (
        <EstadoVacio
          titulo="Pedido no encontrado"
          descripcion="El pedido que buscás no existe o ya no está disponible."
          accion={
            <Boton variante="secundario" onClick={() => window.location.assign(volverA)}>
              Volver al listado
            </Boton>
          }
        />
      )}

      {!cargando && codigoDetalle !== 404 && errorDetalle !== null && (
        <MensajeError variante={varianteDesdeCodigo(codigoDetalle)} mensaje={errorDetalle}>
          <Boton
            variante="secundario"
            tamano="compacto"
            onClick={() => void dispatch(obtenerPedido({ token, id: pedidoId }))}
          >
            Reintentar
          </Boton>
        </MensajeError>
      )}

      {detalle !== null && (
        <>
          <Tarjeta variante="pedido">
            <div className={estilos.resumen}>
              <dl className={estilos.datos}>
                <div className={estilos.dato}>
                  <dt className={estilos.etiqueta}>Fecha</dt>
                  <dd className={estilos.valor}>{formatearFecha(detalle.creadoEn)}</dd>
                </div>
                <div className={estilos.dato}>
                  <dt className={estilos.etiqueta}>Estado</dt>
                  <dd className={estilos.valor}>
                    <EtiquetaEstado variante={varianteEstadoPedido(detalle.estado)}>
                      {etiquetaEstadoPedido(detalle.estado)}
                    </EtiquetaEstado>
                  </dd>
                </div>
                {esCooperativa ? (
                  <div className={estilos.dato}>
                    <dt className={estilos.etiqueta}>Comprador</dt>
                    <dd className={estilos.valor}>Comprador #{detalle.compradorId}</dd>
                  </div>
                ) : (
                  <div className={estilos.dato}>
                    <dt className={estilos.etiqueta}>Cooperativa</dt>
                    <dd className={estilos.valor}>Cooperativa #{detalle.cooperativaId}</dd>
                  </div>
                )}
              </dl>
            </div>

            {detalle.items.length > 0 ? (
              <Tabla
                etiqueta={`Ítems del pedido #${detalle.id}`}
                columnas={COLUMNAS_ITEMS}
                filas={detalle.items}
                obtenerClave={(item) => item.id}
              />
            ) : (
              <p className={estilos.sinItems}>Este pedido no tiene ítems registrados.</p>
            )}

            <p className={estilos.total}>
              Total: <strong>{formatearMoneda(detalle.total)}</strong>
            </p>
          </Tarjeta>

          {esCooperativa && (
            <div className={estilos.acciones}>
              {accion !== null && siguiente !== null ? (
                <Boton
                  variante="primario"
                  onClick={avanzarEstado}
                  cargando={cambiandoEstadoId === detalle.id}
                  textoCargando="Actualizando estado..."
                >
                  {accion}
                </Boton>
              ) : (
                <p role="status" className={estilos.entregado}>
                  Pedido entregado. No hay más pasos disponibles.
                </p>
              )}
            </div>
          )}

          {errorCambioEstado !== null && (
            <MensajeError
              variante={varianteDesdeCodigo(codigoCambioEstado)}
              mensaje={errorCambioEstado}
            />
          )}
        </>
      )}
    </section>
  );
}
