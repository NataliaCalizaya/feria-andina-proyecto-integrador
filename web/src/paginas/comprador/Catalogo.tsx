import { useEffect, useMemo, useState, type FormEvent } from 'react';
import imagenBannerAndino from '../../assets/catalogo-banner-andino.jpg';
import { solicitarApi } from '../../api/cliente';
import { Banner } from '../../componentes/Banner';
import { Boton } from '../../componentes/Boton';
import { Campo } from '../../componentes/Campo';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
import { ImagenProducto } from '../../componentes/ImagenProducto';
import { MensajeError, varianteDesdeCodigo } from '../../componentes/MensajeError';
import { Paginacion } from '../../componentes/Paginacion';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { listarProductos } from '../../features/productos/productosSlice';
import { agregarAlCarrito } from '../../features/pedidos/pedidosSlice';
import { formatearMoneda } from '../../utilidades/formato';
import { etiquetaComercial, varianteStock } from '../../utilidades/estados';
import estilos from './Catalogo.module.css';

const LIMITE_CATALOGO = 12;

interface CooperativaResumen {
  id: number;
  nombre: string;
  cantidadProductos: number;
}

interface RespuestaCooperativasApi {
  cooperativas: CooperativaResumen[];
}

export interface CatalogoProps {
  token: string;
  onAbrirCarrito: () => void;
}

export function Catalogo({ token, onAbrirCarrito }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error, codigoError, pagina, limite, haySiguiente } =
    useAppSelector((state) => state.productos);

  const [cooperativas, setCooperativas] = useState<CooperativaResumen[]>([]);
  const [cooperativaSeleccionada, setCooperativaSeleccionada] = useState<number | null>(
    null,
  );
  const [busqueda, setBusqueda] = useState('');
  const [busquedaActiva, setBusquedaActiva] = useState('');

  useEffect(() => {
    void dispatch(listarProductos({ token, pagina: 1, limite: LIMITE_CATALOGO }));
  }, [dispatch, token]);

  useEffect(() => {
    let activo = true;
    void solicitarApi<RespuestaCooperativasApi>('/api/cooperativas', { token }).then(
      (resultado) => {
        if (activo && resultado.ok) {
          setCooperativas(resultado.datos.cooperativas);
        }
      },
    );
    return () => {
      activo = false;
    };
  }, [token]);

  const nombresCooperativa = useMemo(() => {
    const mapa = new Map<number, string>();
    for (const coop of cooperativas) {
      mapa.set(coop.id, coop.nombre);
    }
    return mapa;
  }, [cooperativas]);

  const cargando = estado === 'cargando';

  function seleccionarCooperativa(cooperativaId: number | null): void {
    setCooperativaSeleccionada(cooperativaId);
    void dispatch(
      listarProductos({
        token,
        pagina: 1,
        limite: LIMITE_CATALOGO,
        ...(cooperativaId !== null ? { cooperativaId } : {}),
        ...(busquedaActiva !== '' ? { buscar: busquedaActiva } : {}),
      }),
    );
  }

  function irAPagina(nuevaPagina: number): void {
    void dispatch(
      listarProductos({
        token,
        pagina: nuevaPagina,
        limite,
        ...(cooperativaSeleccionada !== null
          ? { cooperativaId: cooperativaSeleccionada }
          : {}),
        ...(busquedaActiva !== '' ? { buscar: busquedaActiva } : {}),
      }),
    );
  }

  function manejarBusqueda(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    const termino = busqueda.trim();
    setBusquedaActiva(termino);
    void dispatch(
      listarProductos({
        token,
        pagina: 1,
        limite: LIMITE_CATALOGO,
        ...(cooperativaSeleccionada !== null
          ? { cooperativaId: cooperativaSeleccionada }
          : {}),
        ...(termino !== '' ? { buscar: termino } : {}),
      }),
    );
  }

  function limpiarBusqueda(): void {
    setBusqueda('');
    setBusquedaActiva('');
    void dispatch(
      listarProductos({
        token,
        pagina: 1,
        limite: LIMITE_CATALOGO,
        ...(cooperativaSeleccionada !== null
          ? { cooperativaId: cooperativaSeleccionada }
          : {}),
      }),
    );
  }

  function agregar(productoId: number): void {
    const producto = items.find((item) => item.id === productoId);
    if (!producto) {
      return;
    }
    dispatch(agregarAlCarrito(producto));
    onAbrirCarrito();
  }

  function irAlCatalogo(): void {
    document
      .getElementById('catalogo-productos')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-catalogo">
      <Banner
        sobreTitulo="Feria Andina"
        titulo="Piezas hechas a mano"
        descripcion="Explorá el catálogo de las cooperativas de la Puna y los Valles y armá tu pedido directo."
        imagenUrl={imagenBannerAndino}
        imagenAlt="Puesto artesanal andino con platería, cerámica, marroquinería, instrumentos y cerros coloridos de fondo"
        accion={
          <Boton variante="primario" onClick={irAlCatalogo}>
            Explorar catálogo
          </Boton>
        }
      />

      <header className={estilos.encabezado}>
        <div>
          <h1 id="titulo-catalogo" className={estilos.titulo}>
            Catálogo de artesanías
          </h1>
          <p className={estilos.descripcion}>
            Elegí una cooperativa para explorar sus piezas y confirmar tu pedido.
          </p>
        </div>
      </header>

      {cooperativas.length > 0 && (
        <section
          className={estilos.filtroCooperativas}
          aria-label="Cooperativas de la feria"
        >
          <p className={estilos.etiquetaFiltro}>Cooperativas de la feria</p>
          <div className={estilos.pillsCooperativas}>
            <button
              type="button"
              className={
                cooperativaSeleccionada === null
                  ? estilos.pillActiva
                  : estilos.pillCooperativa
              }
              aria-pressed={cooperativaSeleccionada === null}
              onClick={() => seleccionarCooperativa(null)}
              disabled={cargando}
            >
              Todas las cooperativas
            </button>
            {cooperativas.map((coop) => (
              <button
                key={coop.id}
                type="button"
                className={
                  cooperativaSeleccionada === coop.id
                    ? estilos.pillActiva
                    : estilos.pillCooperativa
                }
                aria-pressed={cooperativaSeleccionada === coop.id}
                onClick={() => seleccionarCooperativa(coop.id)}
                disabled={cargando}
              >
                <span>{coop.nombre}</span>
                <span className={estilos.pillCantidad}>
                  {coop.cantidadProductos}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <form
        className={estilos.barraBusqueda}
        onSubmit={manejarBusqueda}
        role="search"
        aria-label="Buscar productos del catálogo"
      >
        <Campo
          id="buscar-catalogo"
          etiqueta="Buscar producto"
          valor={busqueda}
          alCambiar={setBusqueda}
          placeholder="Ej: Poncho, cerámica..."
          deshabilitado={cargando}
        />
        <div className={estilos.accionesBusqueda}>
          <Boton type="submit" disabled={cargando} anchoCompleto>
            Buscar
          </Boton>
          {busquedaActiva !== '' && (
            <Boton
              variante="secundario"
              onClick={limpiarBusqueda}
              disabled={cargando}
              anchoCompleto
            >
              Limpiar búsqueda
            </Boton>
          )}
        </div>
      </form>

      {error !== null && (
        <MensajeError variante={varianteDesdeCodigo(codigoError)} mensaje={error}>
          <Boton
            variante="secundario"
            tamano="compacto"
            onClick={() => irAPagina(pagina)}
          >
            Reintentar
          </Boton>
        </MensajeError>
      )}

      {cargando && <EstadoCarga mensaje="Cargando catálogo..." />}

      {!cargando && error === null && items.length === 0 && (
        <EstadoVacio
          titulo={
            busquedaActiva !== ''
              ? 'No se encontró el producto'
              : 'No hay productos disponibles'
          }
          descripcion={
            busquedaActiva !== ''
              ? `No encontramos productos que coincidan con "${busquedaActiva}".`
              : cooperativaSeleccionada !== null
                ? 'Esta cooperativa todavía no publicó productos. Probá seleccionando otra.'
                : 'Todavía ninguna cooperativa publicó piezas en el catálogo. Volvé a intentar más tarde.'
          }
          accion={
            busquedaActiva !== '' ? (
              <Boton variante="secundario" onClick={limpiarBusqueda}>
                Limpiar búsqueda
              </Boton>
            ) : cooperativaSeleccionada !== null ? (
              <Boton
                variante="secundario"
                onClick={() => seleccionarCooperativa(null)}
              >
                Ver todas las cooperativas
              </Boton>
            ) : undefined
          }
        />
      )}

      {items.length > 0 && (
        <ul id="catalogo-productos" className={estilos.grilla}>
          {items.map((producto) => (
            <li key={producto.id}>
              <article className={estilos.tarjeta}>
                <div className={estilos.media}>
                  <ImagenProducto
                    id={producto.id}
                    nombre={producto.nombre}
                    imagenUrl={producto.imagenUrl}
                  />

                  <div className={estilos.accion}>
                    <Boton
                      variante="primario"
                      onClick={() => agregar(producto.id)}
                      disabled={producto.stock === 0 || cargando}
                      aria-label={`Agregar ${producto.nombre}`}
                      anchoCompleto
                    >
                      {producto.stock === 0 ? 'Sin stock' : 'Agregar al carrito'}
                    </Boton>
                  </div>
                </div>

                <div className={estilos.info}>
                  <EtiquetaEstado variante={varianteStock(producto.stock)}>
                    {etiquetaComercial(producto.stock)}
                  </EtiquetaEstado>

                  <h2 className={estilos.nombre}>{producto.nombre}</h2>
                  <p className={estilos.procedencia}>
                    {nombresCooperativa.get(producto.cooperativaId) ??
                      `Cooperativa #${producto.cooperativaId}`}
                  </p>

                  <div className={estilos.pie}>
                    <p className={estilos.stock}>Stock: {producto.stock} unidades</p>
                    <p className={estilos.precio}>{formatearMoneda(producto.precio)}</p>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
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
