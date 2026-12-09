import { useEffect, useState } from 'react';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
import { Tabla, type ColumnaTabla } from '../../componentes/Tabla';
import type { UsuarioAutenticado } from '../../dominio';
import { listarPedidos, type Pedido } from '../../features/pedidos/pedidosSlice';
import { listarProductos } from '../../features/productos/productosSlice';
import { obtenerResumenVentas } from '../../features/ventas/ventasSlice';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { etiquetaEstadoPedido, varianteEstadoPedido } from '../../utilidades/estados';
import { formatearFecha, formatearMoneda } from '../../utilidades/formato';
import estilos from './InicioCooperativa.module.css';

const CLAVE_RECORDATORIO = 'feria-andina.recordatorio-stock-oculto';
const UMBRAL_STOCK_BAJO = 3;
const CANTIDAD_ULTIMOS_PEDIDOS = 5;
const VALOR_PIEZA_EJEMPLO = 85000;

function obtenerMesActual(): string {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  return `${anio}-${mes}`;
}

function leerRecordatorioOculto(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_RECORDATORIO) === '1';
  } catch {
    return false;
  }
}

function IconoProductos() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M4 7.5 12 12l8-4.5M12 12v9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoPedidos() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <rect
        x="5"
        y="4"
        width="14"
        height="17"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M9 4.5h6M9 10h6M9 14h4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoVentas() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M3 17 9 11l4 4 8-8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 7h5v5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const COLUMNAS_ULTIMOS_PEDIDOS: Array<ColumnaTabla<Pedido>> = [
  {
    clave: 'pedido',
    encabezado: 'Pedido',
    render: (pedido) => (
      <a className={estilos.enlacePedido} href={`#/cooperativa/pedidos/${pedido.id}`}>
        Pedido #{pedido.id}
      </a>
    ),
  },
  {
    clave: 'comprador',
    encabezado: 'Comprador',
    render: (pedido) => `Comprador #${pedido.compradorId}`,
  },
  {
    clave: 'fecha',
    encabezado: 'Fecha',
    render: (pedido) => formatearFecha(pedido.creadoEn),
  },
  {
    clave: 'estado',
    encabezado: 'Estado',
    render: (pedido) => (
      <EtiquetaEstado variante={varianteEstadoPedido(pedido.estado)}>
        {etiquetaEstadoPedido(pedido.estado)}
      </EtiquetaEstado>
    ),
  },
  {
    clave: 'total',
    encabezado: 'Monto',
    numerica: true,
    render: (pedido) => formatearMoneda(pedido.total),
  },
];

export interface InicioCooperativaProps {
  usuario: UsuarioAutenticado;
  token: string;
}

export function InicioCooperativa({ token }: InicioCooperativaProps) {
  const dispatch = useAppDispatch();
  const { items: productos, estado: estadoProductos } = useAppSelector(
    (state) => state.productos,
  );
  const { lista: pedidos, estadoLista: estadoPedidos } = useAppSelector(
    (state) => state.pedidos,
  );
  const { resumen, estado: estadoVentas } = useAppSelector((state) => state.ventas);

  const [recordatorioOculto, setRecordatorioOculto] = useState<boolean>(
    leerRecordatorioOculto,
  );

  useEffect(() => {
    void dispatch(listarProductos({ token, pagina: 1, limite: 50 }));
    void dispatch(listarPedidos({ token, pagina: 1, limite: 20 }));
    void dispatch(obtenerResumenVentas({ token }));
  }, [dispatch, token]);

  function cerrarRecordatorio(): void {
    setRecordatorioOculto(true);
    try {
      window.localStorage.setItem(CLAVE_RECORDATORIO, '1');
    } catch {
      // Sin acceso a almacenamiento local.
    }
  }

  const productosActivos = productos.filter((producto) => producto.stock > 0).length;
  const productosSinStock = productos.filter((producto) => producto.stock === 0).length;
  const productosStockBajo = productos.filter(
    (producto) => producto.stock > 0 && producto.stock <= UMBRAL_STOCK_BAJO,
  ).length;

  const pedidosPendientes = pedidos.filter(
    (pedido) => pedido.estado === 'recibido',
  ).length;
  const pedidosEnPreparacion = pedidos.filter(
    (pedido) => pedido.estado === 'preparado',
  ).length;

  const ultimosPedidos = [...pedidos]
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.id - a.id)
    .slice(0, CANTIDAD_ULTIMOS_PEDIDOS);

  const mesActual = obtenerMesActual();
  const ventasMesActual =
    resumen?.porMes.find((item) => item.mes === mesActual) ?? null;
  const montoMesActual = ventasMesActual?.montoTotal ?? 0;
  const entregadosMesActual = ventasMesActual?.pedidosEntregados ?? 0;
  const totalEntregadosHistorico =
    resumen?.porMes.reduce((acc, item) => acc + item.pedidosEntregados, 0) ?? 0;

  const cargandoProductos = estadoProductos === 'cargando' && productos.length === 0;
  const cargandoPedidos = estadoPedidos === 'cargando' && pedidos.length === 0;
  const cargandoVentas = estadoVentas === 'cargando' && resumen === null;

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-inicio-cooperativa">
      <header className={estilos.encabezado}>
        <div className={estilos.encabezadoTexto}>
          <p className={estilos.sobreTitulo}>Panel de cooperativa</p>
          <h1 id="titulo-inicio-cooperativa" className={estilos.titulo}>
            Tu cooperativa, en orden
          </h1>
          <p className={estilos.descripcion}>
            Gestioná tu catálogo, prepará los pedidos pendientes y seguí las ventas
            del mes desde un solo lugar.
          </p>
        </div>

        <a href="#/cooperativa/productos" className={estilos.botonPrincipal}>
          + Cargar producto
        </a>
      </header>

      <div className={estilos.accesos}>
        <article className={estilos.tarjeta}>
          <div className={estilos.tarjetaCabecera}>
            <span className={estilos.iconoCaja}>
              <IconoProductos />
            </span>
            <h2 className={estilos.tarjetaTitulo}>Productos y stock</h2>
          </div>

          <div className={estilos.kpiBloque}>
            {cargandoProductos ? (
              <p className={estilos.kpiCargando}>Actualizando catálogo...</p>
            ) : (
              <>
                <p className={estilos.kpiValor}>
                  {productosActivos}{' '}
                  <span className={estilos.kpiEtiqueta}>
                    {productosActivos === 1 ? 'activo' : 'activos'}
                  </span>
                </p>
                <div className={estilos.badges}>
                  {productosSinStock > 0 && (
                    <span className={estilos.badgePeligro}>
                      {productosSinStock} sin stock
                    </span>
                  )}
                  {productosStockBajo > 0 && (
                    <span className={estilos.badgeAlerta}>
                      {productosStockBajo} stock bajo
                    </span>
                  )}
                  {productosSinStock === 0 && productosStockBajo === 0 && (
                    <span className={estilos.badgeOk}>Stock saludable</span>
                  )}
                </div>
              </>
            )}
          </div>

          <p className={estilos.tarjetaDescripcion}>
            Cargá piezas, actualizá precios y controlá las unidades disponibles.
          </p>

          <div className={estilos.tarjetaAcciones}>
            <a href="#/cooperativa/productos" className={estilos.accionPrimaria}>
              Gestionar productos
            </a>
          </div>
        </article>

        <article className={estilos.tarjeta}>
          <div className={estilos.tarjetaCabecera}>
            <span className={estilos.iconoCaja}>
              <IconoPedidos />
            </span>
            <h2 className={estilos.tarjetaTitulo}>Pedidos recibidos</h2>
          </div>

          <div className={estilos.kpiBloque}>
            {cargandoPedidos ? (
              <p className={estilos.kpiCargando}>Consultando pedidos...</p>
            ) : (
              <>
                <p className={estilos.kpiValor}>
                  {pedidosPendientes}{' '}
                  <span className={estilos.kpiEtiqueta}>
                    {pedidosPendientes === 1 ? 'pendiente' : 'pendientes'}
                  </span>
                </p>
                <div className={estilos.badges}>
                  {pedidosPendientes > 0 ? (
                    <span className={estilos.badgePendiente}>
                      {pedidosPendientes} por preparar
                    </span>
                  ) : (
                    <span className={estilos.badgeOk}>Al día</span>
                  )}
                  {pedidosEnPreparacion > 0 && (
                    <span className={estilos.badgeNeutro}>
                      {pedidosEnPreparacion} en preparación
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <p className={estilos.tarjetaDescripcion}>
            Revisá los pedidos nuevos y avanzá su estado hasta la entrega.
          </p>

          <div className={estilos.tarjetaAcciones}>
            <a href="#/cooperativa/pedidos" className={estilos.accionPrimaria}>
              {pedidosPendientes > 0 ? 'Preparar pendientes' : 'Ver pedidos'}
            </a>
          </div>
        </article>

        <article className={estilos.tarjeta}>
          <div className={estilos.tarjetaCabecera}>
            <span className={estilos.iconoCaja}>
              <IconoVentas />
            </span>
            <h2 className={estilos.tarjetaTitulo}>Ventas</h2>
          </div>

          <div className={estilos.kpiBloque}>
            {cargandoVentas ? (
              <p className={estilos.kpiCargando}>Calculando ventas...</p>
            ) : (
              <>
                <p className={estilos.kpiValor}>
                  {formatearMoneda(montoMesActual)}{' '}
                  <span className={estilos.kpiEtiqueta}>este mes</span>
                </p>
                <div className={estilos.badges}>
                  <span className={estilos.badgeNeutro}>
                    {entregadosMesActual}{' '}
                    {entregadosMesActual === 1 ? 'entregado' : 'entregados'} en el mes
                  </span>
                  {resumen !== null && resumen.totalMonto > montoMesActual && (
                    <span className={estilos.badgeNeutro}>
                      Total acumulado: {formatearMoneda(resumen.totalMonto)} (
                      {totalEntregadosHistorico})
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <p className={estilos.tarjetaDescripcion}>
            Consultá totales por producto y por mes sobre pedidos entregados.
          </p>

          <div className={estilos.tarjetaAcciones}>
            <a href="#/cooperativa/ventas" className={estilos.accionPrimaria}>
              Ver panel de ventas
            </a>
          </div>
        </article>
      </div>

      <section
        className={estilos.bloquePedidos}
        aria-labelledby="titulo-ultimos-pedidos"
      >
        <div className={estilos.bloqueCabecera}>
          <div>
            <h2 id="titulo-ultimos-pedidos" className={estilos.bloqueTitulo}>
              Últimos pedidos
            </h2>
            <p className={estilos.bloqueSubtitulo}>
              Resumen rápido de los movimientos más recientes de tu cooperativa.
            </p>
          </div>
          <a href="#/cooperativa/pedidos" className={estilos.enlaceVerTodos}>
            Ver todos
          </a>
        </div>

        {cargandoPedidos ? (
          <p role="status" className={estilos.estadoVacio}>
            Cargando últimos pedidos...
          </p>
        ) : ultimosPedidos.length === 0 ? (
          <p className={estilos.estadoVacio}>
            Todavía no recibiste pedidos. Cuando un comprador confirme uno, va a
            aparecer acá.
          </p>
        ) : (
          <Tabla
            etiqueta="Últimos pedidos recibidos"
            columnas={COLUMNAS_ULTIMOS_PEDIDOS}
            filas={ultimosPedidos}
            obtenerClave={(pedido) => pedido.id}
          />
        )}
      </section>

      {!recordatorioOculto && (
        <aside className={estilos.nota} aria-label="Ayuda de stock">
          <div className={estilos.notaCabecera}>
            <p className={estilos.notaEtiqueta}>Recordatorio</p>
            <button
              type="button"
              className={estilos.botonCerrarNota}
              onClick={cerrarRecordatorio}
              aria-label="Cerrar recordatorio"
              title="Cerrar recordatorio"
            >
              ×
            </button>
          </div>
          <p className={estilos.notaTexto}>
            Al confirmarse un pedido, el stock se descuenta automáticamente. Si un
            comprador solicita más unidades de las disponibles, el pedido no se
            procesa y tu inventario queda intacto. Los precios se muestran en pesos
            argentinos (por ejemplo, {formatearMoneda(VALOR_PIEZA_EJEMPLO)}).
          </p>
        </aside>
      )}
    </section>
  );
}
