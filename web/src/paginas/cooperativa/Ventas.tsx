import { useEffect, useState, type FormEvent } from 'react';
import { Boton } from '../../componentes/Boton';
import { Campo } from '../../componentes/Campo';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { MensajeError, varianteDesdeCodigo } from '../../componentes/MensajeError';
import { Tabla, type ColumnaTabla } from '../../componentes/Tabla';
import { Tarjeta } from '../../componentes/Tarjeta';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  obtenerResumenVentas,
  type VentaPorMes,
  type VentaPorProducto,
} from '../../features/ventas/ventasSlice';
import { formatearMoneda } from '../../utilidades/formato';
import estilos from './Ventas.module.css';

const MES_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const COLUMNAS_PRODUCTO: Array<ColumnaTabla<VentaPorProducto>> = [
  { clave: 'producto', encabezado: 'Producto', render: (item) => item.nombre },
  {
    clave: 'unidades',
    encabezado: 'Unidades',
    numerica: true,
    render: (item) => item.unidadesVendidas,
  },
  {
    clave: 'monto',
    encabezado: 'Monto',
    numerica: true,
    render: (item) => formatearMoneda(item.montoTotal),
  },
];

const COLUMNAS_MES: Array<ColumnaTabla<VentaPorMes>> = [
  { clave: 'mes', encabezado: 'Mes', render: (item) => item.mes },
  {
    clave: 'pedidos',
    encabezado: 'Pedidos entregados',
    numerica: true,
    render: (item) => item.pedidosEntregados,
  },
  {
    clave: 'unidades',
    encabezado: 'Unidades',
    numerica: true,
    render: (item) => item.unidadesVendidas,
  },
  {
    clave: 'monto',
    encabezado: 'Monto',
    numerica: true,
    render: (item) => formatearMoneda(item.montoTotal),
  },
];

export interface VentasProps {
  token: string;
}

export function Ventas({ token }: VentasProps) {
  const dispatch = useAppDispatch();
  const { estado, resumen, error, codigoError } = useAppSelector(
    (state) => state.ventas,
  );

  const [mesInput, setMesInput] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(obtenerResumenVentas({ token }));
  }, [dispatch, token]);

  const cargando = estado === 'cargando';
  const mensajeError = errorLocal ?? error;

  function manejarFiltro(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();

    const limpio = mesInput.trim();
    if (limpio.length === 0) {
      setErrorLocal(null);
      void dispatch(obtenerResumenVentas({ token }));
      return;
    }

    if (!MES_REGEX.test(limpio)) {
      setErrorLocal('Ingresá un mes con formato AAAA-MM (por ejemplo 2026-12).');
      return;
    }

    setErrorLocal(null);
    void dispatch(obtenerResumenVentas({ token, mes: limpio }));
  }

  function limpiarFiltro(): void {
    setMesInput('');
    setErrorLocal(null);
    void dispatch(obtenerResumenVentas({ token }));
  }

  const sinVentas =
    resumen !== null && resumen.porProducto.length === 0 && resumen.porMes.length === 0;

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-ventas">
      <header className={estilos.encabezado}>
        <p className={estilos.sobreTitulo}>Resultados</p>
        <h1 id="titulo-ventas" className={estilos.titulo}>
          Panel de ventas
        </h1>
        <p className={estilos.descripcion}>
          Consultá las ventas de pedidos entregados por producto y por mes. Podés
          filtrar el resumen por un mes puntual.
        </p>
      </header>

      <form className={estilos.filtro} onSubmit={manejarFiltro} noValidate>
        <Campo
          id="ventas-mes"
          etiqueta="Filtrar por mes (AAAA-MM)"
          tipo="month"
          valor={mesInput}
          alCambiar={setMesInput}
          deshabilitado={cargando}
          ayuda="Dejá el campo vacío para ver todos los meses."
        />

        <div className={estilos.accionesFiltro}>
          <Boton
            type="submit"
            className={estilos.botonFiltrar}
            cargando={cargando}
            textoCargando="Filtrando..."
          >
            Filtrar por mes
          </Boton>
          <Boton
            variante="secundario"
            onClick={limpiarFiltro}
            disabled={cargando || mesInput.length === 0}
          >
            Ver todos los meses
          </Boton>
        </div>
      </form>

      {mensajeError !== null && (
        <MensajeError variante={varianteDesdeCodigo(codigoError)} mensaje={mensajeError} />
      )}

      {cargando && <EstadoCarga mensaje="Cargando resumen de ventas..." />}

      {resumen !== null && !cargando && (
        <>
          <div className={estilos.totales}>
            <Tarjeta variante="resumen" className={estilos.tarjetaTotal}>
              <p className={estilos.etiquetaTotal}>Total vendido</p>
              <p className={estilos.valorTotal}>{formatearMoneda(resumen.totalMonto)}</p>
            </Tarjeta>
            <Tarjeta variante="resumen" className={estilos.tarjetaTotal}>
              <p className={estilos.etiquetaTotal}>Unidades entregadas</p>
              <p className={estilos.valorTotal}>{resumen.totalUnidades}</p>
            </Tarjeta>
            {resumen.mesFiltro !== null && (
              <Tarjeta variante="resumen" className={estilos.tarjetaTotal}>
                <p className={estilos.etiquetaTotal}>Mes filtrado</p>
                <p className={estilos.valorTotal}>{resumen.mesFiltro}</p>
              </Tarjeta>
            )}
          </div>

          {sinVentas ? (
            <EstadoVacio
              titulo="Todavía no registrás ventas entregadas."
              descripcion={
                resumen.mesFiltro !== null
                  ? `No hay pedidos entregados en ${resumen.mesFiltro}. Probá con otro mes o quitá el filtro.`
                  : 'Cuando entregues pedidos, las ventas van a aparecer en este panel agrupadas por producto y por mes.'
              }
            />
          ) : (
            <div className={estilos.tablas}>
              <section className={estilos.subbloque} aria-labelledby="titulo-ventas-producto">
                <h2 id="titulo-ventas-producto" className={estilos.subtitulo}>
                  Ventas por producto
                </h2>
                {resumen.porProducto.length === 0 ? (
                  <EstadoVacio
                    titulo="Sin ventas por producto"
                    descripcion="No hay unidades vendidas para el filtro seleccionado."
                  />
                ) : (
                  <Tabla
                    etiqueta="Ventas por producto"
                    columnas={COLUMNAS_PRODUCTO}
                    filas={resumen.porProducto}
                    obtenerClave={(item) => item.productoId}
                  />
                )}
              </section>

              <section className={estilos.subbloque} aria-labelledby="titulo-ventas-mes">
                <h2 id="titulo-ventas-mes" className={estilos.subtitulo}>
                  Ventas por mes
                </h2>
                {resumen.porMes.length === 0 ? (
                  <EstadoVacio
                    titulo="Sin ventas por mes"
                    descripcion="No hay entregas registradas para el filtro seleccionado."
                  />
                ) : (
                  <Tabla
                    etiqueta="Ventas por mes"
                    columnas={COLUMNAS_MES}
                    filas={resumen.porMes}
                    obtenerClave={(item) => item.mes}
                  />
                )}
              </section>
            </div>
          )}
        </>
      )}
    </section>
  );
}
