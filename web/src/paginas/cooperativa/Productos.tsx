import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Boton } from '../../componentes/Boton';
import { Campo } from '../../componentes/Campo';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
import { ImagenProducto } from '../../componentes/ImagenProducto';
import { MensajeError, varianteDesdeCodigo } from '../../componentes/MensajeError';
import { Modal } from '../../componentes/Modal';
import { Paginacion } from '../../componentes/Paginacion';
import { Tabla, type ColumnaTabla } from '../../componentes/Tabla';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  listarProductos,
  limpiarEliminacionProducto,
  limpiarFormularioProducto,
  subirImagenProducto,
  type Producto,
} from '../../features/productos/productosSlice';
import { etiquetaStock, varianteStock } from '../../utilidades/estados';
import { formatearMoneda } from '../../utilidades/formato';
import estilos from './Productos.module.css';

const LIMITE_PRODUCTOS = 20;
const TAMANO_MAX_IMAGEN_BYTES = 3 * 1024 * 1024;
const TIPOS_IMAGEN_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface ImagenPendiente {
  tipoMime: string;
  contenidoBase64: string;
  vistaPrevia: string;
  nombreArchivo: string;
}

function leerArchivoComoDataUrl(archivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === 'string') {
        resolve(lector.result);
      } else {
        reject(new Error('No se pudo leer la imagen seleccionada.'));
      }
    };
    lector.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    lector.readAsDataURL(archivo);
  });
}

interface BorradorProducto {
  id: number | null;
  nombre: string;
  precio: string;
  stock: string;
  imagenUrl: string | null;
}

const BORRADOR_VACIO: BorradorProducto = {
  id: null,
  nombre: '',
  precio: '',
  stock: '',
  imagenUrl: null,
};

function validarBorrador(borrador: BorradorProducto): string | null {
  const nombre = borrador.nombre.trim();
  const precio = Number(borrador.precio);
  const stock = Number(borrador.stock);

  if (nombre.length === 0) {
    return 'Ingresá el nombre del producto.';
  }
  if (
    borrador.precio.trim() === '' ||
    !Number.isInteger(precio) ||
    precio < 0
  ) {
    return 'Ingresá un precio entero mayor o igual a 0.';
  }
  if (
    borrador.stock.trim() === '' ||
    !Number.isInteger(stock) ||
    stock < 0
  ) {
    return 'Ingresá un stock entero mayor o igual a 0.';
  }

  return null;
}

export interface ProductosProps {
  token: string;
}

export function Productos({ token }: ProductosProps) {
  const dispatch = useAppDispatch();
  const {
    items,
    estado,
    error,
    codigoError,
    pagina,
    limite,
    haySiguiente,
    guardando,
    errorFormulario,
    codigoFormulario,
    eliminandoId,
    errorEliminacion,
    codigoEliminacion,
  } = useAppSelector((state) => state.productos);

  const [borrador, setBorrador] = useState<BorradorProducto>(BORRADOR_VACIO);
  const [imagenPendiente, setImagenPendiente] = useState<ImagenPendiente | null>(null);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [busquedaActiva, setBusquedaActiva] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [productoAEliminar, setProductoAEliminar] = useState<Producto | null>(null);
  const inputImagenRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void dispatch(listarProductos({ token, pagina: 1, limite: LIMITE_PRODUCTOS }));
  }, [dispatch, token]);

  useEffect(() => {
    return () => {
      dispatch(limpiarFormularioProducto());
      dispatch(limpiarEliminacionProducto());
    };
  }, [dispatch]);

  useEffect(() => {
    if (mensajeExito === null) {
      return;
    }
    const temporizador = window.setTimeout(() => {
      setMensajeExito(null);
    }, 5000);
    return () => {
      window.clearTimeout(temporizador);
    };
  }, [mensajeExito]);

  const cargando = estado === 'cargando';
  const editando = borrador.id !== null;
  const mensajeFormulario = errorLocal ?? errorFormulario;

  function irAPagina(nuevaPagina: number): void {
    void dispatch(
      listarProductos({
        token,
        pagina: nuevaPagina,
        limite,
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
        limite,
        ...(termino !== '' ? { buscar: termino } : {}),
      }),
    );
  }

  function limpiarBusqueda(): void {
    setBusqueda('');
    setBusquedaActiva('');
    void dispatch(listarProductos({ token, pagina: 1, limite }));
  }

  function limpiarBorrador(): void {
    setBorrador(BORRADOR_VACIO);
    setImagenPendiente(null);
    setErrorLocal(null);
    if (inputImagenRef.current !== null) {
      inputImagenRef.current.value = '';
    }
    dispatch(limpiarFormularioProducto());
  }

  function iniciarEdicion(producto: Producto): void {
    setBorrador({
      id: producto.id,
      nombre: producto.nombre,
      precio: String(producto.precio),
      stock: String(producto.stock),
      imagenUrl: producto.imagenUrl ?? null,
    });
    setImagenPendiente(null);
    if (inputImagenRef.current !== null) {
      inputImagenRef.current.value = '';
    }
    setErrorLocal(null);
    setMensajeExito(null);
    dispatch(limpiarFormularioProducto());
  }

  async function manejarSeleccionImagen(
    evento: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const archivo = evento.target.files?.[0];
    if (!archivo) {
      return;
    }

    if (!TIPOS_IMAGEN_PERMITIDOS.has(archivo.type)) {
      setErrorLocal('Formato no permitido. Elegí una imagen JPG, PNG o WebP.');
      evento.target.value = '';
      return;
    }

    if (archivo.size > TAMANO_MAX_IMAGEN_BYTES) {
      setErrorLocal('La imagen supera el máximo de 3 MB.');
      evento.target.value = '';
      return;
    }

    try {
      const dataUrl = await leerArchivoComoDataUrl(archivo);
      const coma = dataUrl.indexOf(',');
      if (coma === -1) {
        setErrorLocal('No se pudo procesar la imagen seleccionada.');
        return;
      }

      setErrorLocal(null);
      setImagenPendiente({
        tipoMime: archivo.type,
        contenidoBase64: dataUrl.slice(coma + 1),
        vistaPrevia: dataUrl,
        nombreArchivo: archivo.name,
      });
    } catch {
      setErrorLocal('No se pudo leer el archivo de imagen.');
    }
  }

  function quitarImagen(): void {
    setImagenPendiente(null);
    setBorrador((previo) => ({ ...previo, imagenUrl: null }));
    if (inputImagenRef.current !== null) {
      inputImagenRef.current.value = '';
    }
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setMensajeExito(null);

    const errorValidacion = validarBorrador(borrador);
    if (errorValidacion !== null) {
      setErrorLocal(errorValidacion);
      return;
    }

    setErrorLocal(null);

    let imagenUrlFinal: string | null = borrador.imagenUrl;
    if (imagenPendiente !== null) {
      setSubiendoImagen(true);
      const subida = await dispatch(
        subirImagenProducto({
          token,
          tipoMime: imagenPendiente.tipoMime,
          contenidoBase64: imagenPendiente.contenidoBase64,
        }),
      );
      setSubiendoImagen(false);

      if (!subirImagenProducto.fulfilled.match(subida)) {
        setErrorLocal(subida.payload ?? 'No se pudo subir la imagen del producto.');
        return;
      }
      imagenUrlFinal = subida.payload;
    }

    const datos = {
      nombre: borrador.nombre.trim(),
      precio: Number(borrador.precio),
      stock: Number(borrador.stock),
      ...(imagenUrlFinal !== null || borrador.id !== null
        ? { imagenUrl: imagenUrlFinal }
        : {}),
    };

    if (borrador.id === null) {
      const resultado = await dispatch(crearProducto({ token, datos }));
      if (crearProducto.fulfilled.match(resultado)) {
        limpiarBorrador();
        setMensajeExito(`Producto "${resultado.payload.nombre}" creado con éxito.`);
      }
      return;
    }

    const resultado = await dispatch(
      actualizarProducto({ token, id: borrador.id, datos }),
    );
    if (actualizarProducto.fulfilled.match(resultado)) {
      limpiarBorrador();
      setMensajeExito(`Producto "${resultado.payload.nombre}" actualizado con éxito.`);
    }
  }

  function abrirConfirmacion(producto: Producto): void {
    dispatch(limpiarEliminacionProducto());
    setProductoAEliminar(producto);
  }

  function cerrarConfirmacion(): void {
    if (eliminandoId !== null) {
      return;
    }
    setProductoAEliminar(null);
    dispatch(limpiarEliminacionProducto());
  }

  async function confirmarEliminacion(): Promise<void> {
    if (productoAEliminar === null) {
      return;
    }

    const resultado = await dispatch(
      eliminarProducto({ token, id: productoAEliminar.id }),
    );

    if (eliminarProducto.fulfilled.match(resultado)) {
      setProductoAEliminar(null);
    }
  }

  const columnas: Array<ColumnaTabla<Producto>> = [
    {
      clave: 'producto',
      encabezado: 'Producto',
      render: (producto) => (
        <div className={estilos.celdaProductoFila}>
          <div className={estilos.miniatura}>
            <ImagenProducto
              id={producto.id}
              nombre={producto.nombre}
              imagenUrl={producto.imagenUrl}
            />
          </div>
          <div className={estilos.celdaProducto}>
            <span className={estilos.nombreProducto}>{producto.nombre}</span>
            <span className={estilos.idProducto}>Producto #{producto.id}</span>
          </div>
        </div>
      ),
    },
    {
      clave: 'precio',
      encabezado: 'Precio',
      numerica: true,
      render: (producto) => formatearMoneda(producto.precio),
    },
    {
      clave: 'stock',
      encabezado: 'Stock',
      render: (producto) => (
        <div className={estilos.celdaStock}>
          <EtiquetaEstado variante={varianteStock(producto.stock)}>
            {etiquetaStock(producto.stock)}
          </EtiquetaEstado>
          <span className={estilos.detalleStock}>
            {producto.stock === 0 ? '0 unidades disponibles' : `Stock: ${producto.stock}`}
          </span>
        </div>
      ),
    },
    {
      clave: 'acciones',
      encabezado: 'Acciones',
      render: (producto) => (
        <div className={estilos.accionesFila}>
          <Boton
            variante="secundario"
            tamano="compacto"
            onClick={() => iniciarEdicion(producto)}
          >
            Editar {producto.nombre}
          </Boton>
          <Boton
            variante="peligro"
            tamano="compacto"
            onClick={() => abrirConfirmacion(producto)}
          >
            Dar de baja {producto.nombre}
          </Boton>
        </div>
      ),
    },
  ];

  const errorEliminarConPedidos = codigoEliminacion === 409;

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-productos">
      <header className={estilos.encabezado}>
        <p className={estilos.sobreTitulo}>Catálogo propio</p>
        <h1 id="titulo-productos" className={estilos.titulo}>
          Mis productos y stock
        </h1>
        <p className={estilos.descripcion}>
          Cargá piezas nuevas, actualizá precios y mantené el stock al día. El stock se
          descuenta automáticamente al confirmar un pedido.
        </p>
      </header>

      <div className={estilos.diseno}>
        <form className={estilos.formulario} onSubmit={(evento) => void manejarEnvio(evento)} noValidate>
          <div className={estilos.formularioEncabezado}>
            <h2 className={estilos.subtitulo}>
              {editando ? 'Editar producto' : 'Nuevo producto'}
            </h2>
            {editando && (
              <Boton variante="fantasma" tamano="compacto" onClick={limpiarBorrador}>
                Cancelar edición
              </Boton>
            )}
          </div>

          <Campo
            id="producto-nombre"
            etiqueta="Nombre del producto"
            valor={borrador.nombre}
            alCambiar={(valor) => setBorrador((previo) => ({ ...previo, nombre: valor }))}
            placeholder="Ej: Poncho de lana de llama"
            requerido
            deshabilitado={guardando}
          />

          <Campo
            id="producto-precio"
            etiqueta="Precio (ARS)"
            tipo="number"
            valor={borrador.precio}
            alCambiar={(valor) => setBorrador((previo) => ({ ...previo, precio: valor }))}
            placeholder="85000"
            min={0}
            step={1}
            inputMode="numeric"
            requerido
            deshabilitado={guardando}
          />

          <Campo
            id="producto-stock"
            etiqueta="Stock disponible"
            tipo="number"
            valor={borrador.stock}
            alCambiar={(valor) => setBorrador((previo) => ({ ...previo, stock: valor }))}
            placeholder="10"
            min={0}
            step={1}
            inputMode="numeric"
            requerido
            deshabilitado={guardando || subiendoImagen}
            ayuda="Las unidades se descuentan al confirmar cada pedido."
          />

          <div className={estilos.campoArchivo}>
            <label htmlFor="producto-imagen" className={estilos.etiquetaArchivo}>
              Imagen del producto (opcional)
            </label>
            <input
              ref={inputImagenRef}
              id="producto-imagen"
              name="imagen"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className={estilos.entradaArchivo}
              onChange={(evento) => void manejarSeleccionImagen(evento)}
              disabled={guardando || subiendoImagen}
            />
            <p className={estilos.ayudaArchivo}>
              Formatos JPG, PNG o WebP hasta 3 MB.
            </p>

            {(imagenPendiente !== null ||
              (borrador.imagenUrl !== null && borrador.imagenUrl.length > 0)) && (
              <div className={estilos.previaCaja}>
                <img
                  src={imagenPendiente?.vistaPrevia ?? borrador.imagenUrl ?? undefined}
                  alt="Vista previa del producto"
                  className={estilos.previaImagen}
                />
                <div className={estilos.previaMeta}>
                  <span className={estilos.previaNombre}>
                    {imagenPendiente?.nombreArchivo ?? 'Imagen actual cargada'}
                  </span>
                  <Boton
                    variante="secundario"
                    tamano="compacto"
                    onClick={quitarImagen}
                    disabled={guardando || subiendoImagen}
                  >
                    Quitar imagen
                  </Boton>
                </div>
              </div>
            )}
          </div>

          {mensajeFormulario !== null && (
            <MensajeError
              variante={errorLocal !== null ? 'error' : varianteDesdeCodigo(codigoFormulario)}
              mensaje={mensajeFormulario}
            />
          )}

          <Boton
            type="submit"
            cargando={guardando || subiendoImagen}
            textoCargando={subiendoImagen ? 'Subiendo imagen...' : 'Guardando...'}
            anchoCompleto
          >
            {editando ? 'Guardar cambios' : 'Agregar producto'}
          </Boton>
        </form>

        <div className={estilos.listado}>
          <form
            className={estilos.barraBusqueda}
            onSubmit={manejarBusqueda}
            role="search"
            aria-label="Buscar en mis productos"
          >
            <Campo
              id="buscar-productos"
              etiqueta="Buscar por nombre"
              valor={busqueda}
              alCambiar={setBusqueda}
              placeholder="Ej: Poncho, mate..."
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

          {cargando && <EstadoCarga mensaje="Actualizando catálogo..." />}

          {!cargando && error === null && items.length === 0 && (
            <EstadoVacio
              titulo={
                busquedaActiva !== ''
                  ? 'No se encontró el producto'
                  : 'Todavía no cargaste productos.'
              }
              descripcion={
                busquedaActiva !== ''
                  ? `No encontramos productos que coincidan con "${busquedaActiva}".`
                  : 'Usá el formulario para agregar tu primera pieza al catálogo y empezar a recibir pedidos.'
              }
              accion={
                busquedaActiva !== '' ? (
                  <Boton variante="secundario" onClick={limpiarBusqueda}>
                    Limpiar búsqueda
                  </Boton>
                ) : undefined
              }
            />
          )}

          {items.length > 0 && (
            <>
              <Tabla
                etiqueta="Mis productos y stock"
                columnas={columnas}
                filas={items}
                obtenerClave={(producto) => producto.id}
              />

              <Paginacion
                pagina={pagina}
                haySiguiente={haySiguiente}
                deshabilitado={cargando}
                onAnterior={() => irAPagina(pagina - 1)}
                onSiguiente={() => irAPagina(pagina + 1)}
              />
            </>
          )}
        </div>
      </div>

      {mensajeExito !== null && (
        <div
          role="status"
          aria-live="polite"
          className={estilos.toast}
        >
          <span className={estilos.toastIcono} aria-hidden="true">
            ✓
          </span>
          <p className={estilos.toastTexto}>{mensajeExito}</p>
          <button
            type="button"
            className={estilos.toastCerrar}
            onClick={() => setMensajeExito(null)}
            aria-label="Cerrar aviso"
          >
            ×
          </button>
        </div>
      )}

      <Modal
        abierto={productoAEliminar !== null}
        titulo="Dar de baja producto"
        onCerrar={cerrarConfirmacion}
        puedeCerrar={eliminandoId === null}
      >
        {productoAEliminar !== null && (
          <div className={estilos.confirmacion}>
            <p className={estilos.confirmacionTexto}>
              ¿Querés dar de baja <strong>{productoAEliminar.nombre}</strong>? Esta
              acción no se puede deshacer.
            </p>

            {errorEliminacion !== null && (
              <MensajeError
                variante={errorEliminarConPedidos ? 'conflicto' : varianteDesdeCodigo(codigoEliminacion)}
                mensaje={
                  errorEliminarConPedidos
                    ? `No se puede dar de baja el producto porque tiene pedidos asociados. ${errorEliminacion}`
                    : errorEliminacion
                }
              />
            )}

            <div className={estilos.confirmacionAcciones}>
              <Boton
                variante="peligro"
                onClick={() => void confirmarEliminacion()}
                cargando={eliminandoId === productoAEliminar.id}
                textoCargando="Dando de baja..."
              >
                Confirmar baja
              </Boton>
              <Boton
                variante="secundario"
                onClick={cerrarConfirmacion}
                disabled={eliminandoId !== null}
              >
                Cancelar
              </Boton>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
