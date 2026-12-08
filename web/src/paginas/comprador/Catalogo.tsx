import { useEffect } from 'react';
import { Boton } from '../../componentes/Boton';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
import { MensajeError, varianteDesdeCodigo } from '../../componentes/MensajeError';
import { Paginacion } from '../../componentes/Paginacion';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { listarProductos } from '../../features/productos/productosSlice';
import { agregarAlCarrito } from '../../features/pedidos/pedidosSlice';
import {
  colorMarcador,
  formatearMoneda,
  inicialProducto,
} from '../../utilidades/formato';
import { etiquetaComercial, varianteStock } from '../../utilidades/estados';
import estilos from './Catalogo.module.css';

const LIMITE_CATALOGO = 12;

export interface CatalogoProps {
  token: string;
  onAbrirCarrito: () => void;
}

export function Catalogo({ token, onAbrirCarrito }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error, codigoError, pagina, limite, haySiguiente } =
    useAppSelector((state) => state.productos);

  useEffect(() => {
    void dispatch(listarProductos({ token, pagina: 1, limite: LIMITE_CATALOGO }));
  }, [dispatch, token]);

  const cargando = estado === 'cargando';

  function irAPagina(nuevaPagina: number): void {
    void dispatch(listarProductos({ token, pagina: nuevaPagina, limite }));
  }

  function agregar(productoId: number): void {
    const producto = items.find((item) => item.id === productoId);
    if (!producto) {
      return;
    }
    dispatch(agregarAlCarrito(producto));
    onAbrirCarrito();
  }

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-catalogo">
      <header className={estilos.encabezado}>
        <div>
          <p className={estilos.sobreTitulo}>Selección de temporada</p>
          <h1 id="titulo-catalogo" className={estilos.titulo}>
            Catálogo de <em>artesanías</em>
          </h1>
          <p className={estilos.descripcion}>
            Piezas únicas tejidas y moldeadas a mano. Elegí tus favoritas y armá un
            pedido por cooperativa.
          </p>
        </div>
      </header>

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
          titulo="No hay productos disponibles"
          descripcion="Todavía ninguna cooperativa publicó piezas en el catálogo. Volvé a intentar más tarde."
        />
      )}

      {items.length > 0 && (
        <ul className={estilos.grilla}>
          {items.map((producto) => (
            <li key={producto.id}>
              <article className={estilos.tarjeta}>
                <div
                  className={estilos.marcador}
                  style={{ backgroundColor: colorMarcador(producto.id) }}
                  aria-hidden="true"
                >
                  <span className={estilos.inicial}>{inicialProducto(producto.nombre)}</span>
                </div>

                <div className={estilos.info}>
                  <EtiquetaEstado variante={varianteStock(producto.stock)}>
                    {etiquetaComercial(producto.stock)}
                  </EtiquetaEstado>

                  <h2 className={estilos.nombre}>{producto.nombre}</h2>
                  <p className={estilos.procedencia}>
                    Cooperativa #{producto.cooperativaId}
                  </p>
                  <p className={estilos.stock}>Stock: {producto.stock} unidades</p>
                  <p className={estilos.precio}>{formatearMoneda(producto.precio)}</p>

                  <Boton
                    variante="secundario"
                    onClick={() => agregar(producto.id)}
                    disabled={producto.stock === 0 || cargando}
                    aria-label={`Agregar ${producto.nombre}`}
                    anchoCompleto
                  >
                    {producto.stock === 0 ? 'Sin stock' : 'Agregar al carrito'}
                  </Boton>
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
