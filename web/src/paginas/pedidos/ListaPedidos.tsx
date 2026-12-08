import { useEffect } from 'react';
import { Boton } from '../../componentes/Boton';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
import { MensajeError, varianteDesdeCodigo } from '../../componentes/MensajeError';
import { Paginacion } from '../../componentes/Paginacion';
import { Tabla, type ColumnaTabla } from '../../componentes/Tabla';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { listarPedidos, type Pedido } from '../../features/pedidos/pedidosSlice';
import type { RolUsuario } from '../../dominio';
import { etiquetaEstadoPedido, varianteEstadoPedido } from '../../utilidades/estados';
import { formatearFecha, formatearMoneda } from '../../utilidades/formato';
import estilos from './ListaPedidos.module.css';

const LIMITE_PEDIDOS = 20;

export interface ListaPedidosProps {
  token: string;
  rol: RolUsuario;
}

export function ListaPedidos({ token, rol }: ListaPedidosProps) {
  const dispatch = useAppDispatch();
  const {
    lista,
    estadoLista,
    errorLista,
    codigoLista,
    pagina,
    limite,
    haySiguiente,
  } = useAppSelector((state) => state.pedidos);

  const esCooperativa = rol === 'cooperativa';

  useEffect(() => {
    void dispatch(listarPedidos({ token, pagina: 1, limite: LIMITE_PEDIDOS }));
  }, [dispatch, token]);

  const cargando = estadoLista === 'cargando';

  function irAPagina(nuevaPagina: number): void {
    void dispatch(listarPedidos({ token, pagina: nuevaPagina, limite }));
  }

  const columnas: Array<ColumnaTabla<Pedido>> = [
    {
      clave: 'pedido',
      encabezado: 'Pedido',
      render: (pedido) => (
        <a className={estilos.enlace} href={`#/${rol}/pedidos/${pedido.id}`}>
          Pedido #{pedido.id}
        </a>
      ),
    },
    {
      clave: 'fecha',
      encabezado: 'Fecha',
      render: (pedido) => formatearFecha(pedido.creadoEn),
    },
  ];

  if (esCooperativa) {
    columnas.push({
      clave: 'comprador',
      encabezado: 'Comprador',
      render: (pedido) => `Comprador #${pedido.compradorId}`,
    });
  }

  columnas.push(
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
      clave: 'items',
      encabezado: 'Ítems',
      numerica: true,
      render: (pedido) => pedido.items.length,
    },
    {
      clave: 'total',
      encabezado: 'Total',
      numerica: true,
      render: (pedido) => formatearMoneda(pedido.total),
    },
    {
      clave: 'acciones',
      encabezado: 'Acciones',
      render: (pedido) => (
        <a
          className={estilos.accion}
          href={`#/${rol}/pedidos/${pedido.id}`}
          aria-label={`Ver detalle del pedido #${pedido.id}`}
        >
          Ver detalle
        </a>
      ),
    },
  );

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-pedidos">
      <header className={estilos.encabezado}>
        <p className={estilos.sobreTitulo}>
          {esCooperativa ? 'Gestión de pedidos' : 'Tu historial'}
        </p>
        <h1 id="titulo-pedidos" className={estilos.titulo}>
          {esCooperativa ? (
            <>
              Pedidos <em>recibidos</em>
            </>
          ) : (
            <>
              Mis <em>pedidos</em>
            </>
          )}
        </h1>
        <p className={estilos.descripcion}>
          {esCooperativa
            ? 'Revisá cada pedido y avanzá el estado de recibido a preparado y de preparado a entregado.'
            : 'Consultá el estado y el detalle de cada pedido que confirmaste.'}
        </p>
      </header>

      {errorLista !== null && (
        <MensajeError variante={varianteDesdeCodigo(codigoLista)} mensaje={errorLista}>
          <Boton
            variante="secundario"
            tamano="compacto"
            onClick={() => irAPagina(pagina)}
          >
            Reintentar
          </Boton>
        </MensajeError>
      )}

      {cargando && <EstadoCarga mensaje="Cargando pedidos..." />}

      {!cargando && errorLista === null && lista.length === 0 && (
        <EstadoVacio
          titulo={esCooperativa ? 'No hay pedidos para mostrar' : 'Todavía no hiciste pedidos'}
          descripcion={
            esCooperativa
              ? 'Cuando un comprador confirme un pedido con tus productos va a aparecer acá.'
              : 'Cuando confirmes tu primer pedido desde el catálogo, vas a poder seguirlo desde esta sección.'
          }
        />
      )}

      {lista.length > 0 && (
        <Tabla
          etiqueta={esCooperativa ? 'Pedidos recibidos' : 'Mis pedidos'}
          columnas={columnas}
          filas={lista}
          obtenerClave={(pedido) => pedido.id}
        />
      )}

      <Paginacion
        pagina={pagina}
        haySiguiente={haySiguiente}
        deshabilitado={cargando}
        onAnterior={() => irAPagina(pagina - 1)}
        onSiguiente={() => irAPagina(pagina + 1)}
      />
    </section>
  );
}
