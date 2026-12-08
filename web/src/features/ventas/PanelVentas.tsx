import { useEffect, useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { obtenerResumenVentas } from './ventasSlice';
import styles from './PanelVentas.module.css';

const formatoPesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const MES_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export function PanelVentas() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const { estado, resumen, error } = useAppSelector((state) => state.ventas);
  const [mesInput, setMesInput] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  useEffect(() => {
    if (token !== null) {
      void dispatch(obtenerResumenVentas({ token }));
    }
  }, [dispatch, token]);

  const cargando = estado === 'cargando';
  const mensajeError = errorLocal ?? error;

  function manejarFiltro(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    if (token === null) {
      return;
    }

    const limpio = mesInput.trim();
    if (limpio.length === 0) {
      setErrorLocal(null);
      void dispatch(obtenerResumenVentas({ token }));
      return;
    }

    if (!MES_REGEX.test(limpio)) {
      setErrorLocal('Ingresá un mes con formato AAAA-MM (ej: 2026-12).');
      return;
    }

    setErrorLocal(null);
    void dispatch(obtenerResumenVentas({ token, mes: limpio }));
  }

  function manejarLimpiarFiltro(): void {
    setMesInput('');
    setErrorLocal(null);
    if (token !== null) {
      void dispatch(obtenerResumenVentas({ token }));
    }
  }

  return (
    <section
      className={styles.panel}
      aria-labelledby="titulo-panel-ventas"
    >
      <h3 id="titulo-panel-ventas" className={styles.titulo}>
        Panel de ventas
      </h3>

      <form className={styles.filtro} onSubmit={manejarFiltro} noValidate>
        <div className={styles.campo}>
          <label htmlFor="ventas-mes" className={styles.etiqueta}>
            Filtrar por mes (AAAA-MM)
          </label>
          <input
            id="ventas-mes"
            name="mes"
            type="month"
            className={styles.entrada}
            value={mesInput}
            onChange={(e) => setMesInput(e.target.value)}
            placeholder="2026-12"
            disabled={cargando}
          />
        </div>

        <div className={styles.acciones}>
          <button
            type="submit"
            className={styles.botonPrimario}
            disabled={cargando}
          >
            Filtrar por mes
          </button>
          <button
            type="button"
            className={styles.botonSecundario}
            onClick={manejarLimpiarFiltro}
            disabled={cargando}
          >
            Ver todos los meses
          </button>
        </div>
      </form>

      {mensajeError !== null && (
        <p role="alert" className={styles.alerta}>
          {mensajeError}
        </p>
      )}

      {cargando && (
        <p role="status" className={styles.estado}>
          Cargando resumen de ventas...
        </p>
      )}

      {resumen !== null && !cargando && (
        <div className={styles.contenido}>
          <div className={styles.totalesGenerales}>
            <article className={styles.tarjetaTotal}>
              <p className={styles.etiquetaTotal}>Total vendido</p>
              <p className={styles.valorTotal}>
                {formatoPesos.format(resumen.totalMonto)}
              </p>
            </article>
            <article className={styles.tarjetaTotal}>
              <p className={styles.etiquetaTotal}>Unidades entregadas</p>
              <p className={styles.valorTotal}>{resumen.totalUnidades}</p>
            </article>
          </div>

          {resumen.porProducto.length === 0 && resumen.porMes.length === 0 ? (
            <p className={styles.vacio}>
              Todavía no registrás ventas entregadas
              {resumen.mesFiltro !== null ? ` en ${resumen.mesFiltro}` : ''}.
            </p>
          ) : (
            <>
              <div className={styles.subbloque}>
                <h4 className={styles.subtitulo}>Ventas por producto</h4>
                <ul className={styles.lista}>
                  {resumen.porProducto.map((item) => (
                    <li key={item.productoId} className={styles.item}>
                      <article className={styles.tarjeta}>
                        <p className={styles.nombre}>{item.nombre}</p>
                        <p className={styles.detalleTotal}>
                          {item.unidadesVendidas} u. ·{' '}
                          <strong>{formatoPesos.format(item.montoTotal)}</strong>
                        </p>
                      </article>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.subbloque}>
                <h4 className={styles.subtitulo}>Ventas por mes</h4>
                <ul className={styles.lista}>
                  {resumen.porMes.map((item) => (
                    <li key={item.mes} className={styles.item}>
                      <article className={styles.tarjeta}>
                        <p className={styles.nombre}>{item.mes}</p>
                        <p className={styles.detalleTotal}>
                          {item.pedidosEntregados} pedidos ·{' '}
                          {item.unidadesVendidas} u. ·{' '}
                          <strong>{formatoPesos.format(item.montoTotal)}</strong>
                        </p>
                      </article>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
