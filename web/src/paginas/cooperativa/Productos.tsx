import { useEffect, useState, type FormEvent } from 'react';
import { Boton } from '../../componentes/Boton';
import { Campo } from '../../componentes/Campo';
import { EstadoCarga, EstadoVacio } from '../../componentes/EstadoVacio';
import { EtiquetaEstado } from '../../componentes/EtiquetaEstado';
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
  type Producto,
} from '../../features/productos/productosSlice';
import { etiquetaStock, varianteStock } from '../../utilidades/estados';
import { formatearMoneda } from '../../utilidades/formato';
import estilos from './Productos.module.css';

const LIMITE_PRODUCTOS = 20;

interface BorradorProducto {
  id: number | null;
  nombre: string;
  precio: string;
  stock: string;
}

const BORRADOR_VACIO: BorradorProducto = {
  id: null,
  nombre: '',
  precio: '',
  stock: '',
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
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [productoAEliminar, setProductoAEliminar] = useState<Producto | null>(null);

  useEffect(() => {
    void dispatch(listarProductos({ token, pagina: 1, limite: LIMITE_PRODUCTOS }));
  }, [dispatch, token]);

  useEffect(() => {
    return () => {
      dispatch(limpiarFormularioProducto());
      dispatch(limpiarEliminacionProducto());
    };
  }, [dispatch]);

  const cargando = estado === 'cargando';
  const editando = borrador.id !== null;
  const mensajeFormulario = errorLocal ?? errorFormulario;

  function irAPagina(nuevaPagina: number): void {
    void dispatch(listarProductos({ token, pagina: nuevaPagina, limite }));
  }

  function limpiarBorrador(): void {
    setBorrador(BORRADOR_VACIO);
    setErrorLocal(null);
    dispatch(limpiarFormularioProducto());
  }

  function iniciarEdicion(producto: Producto): void {
    setBorrador({
      id: producto.id,
      nombre: producto.nombre,
      precio: String(producto.precio),
      stock: String(producto.stock),
    });
    setErrorLocal(null);
    dispatch(limpiarFormularioProducto());
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();

    const errorValidacion = validarBorrador(borrador);
    if (errorValidacion !== null) {
      setErrorLocal(errorValidacion);
      return;
    }

    setErrorLocal(null);

    const datos = {
      nombre: borrador.nombre.trim(),
      precio: Number(borrador.precio),
      stock: Number(borrador.stock),
    };

    if (borrador.id === null) {
      const resultado = await dispatch(crearProducto({ token, datos }));
      if (crearProducto.fulfilled.match(resultado)) {
        limpiarBorrador();
      }
      return;
    }

    const resultado = await dispatch(
      actualizarProducto({ token, id: borrador.id, datos }),
    );
    if (actualizarProducto.fulfilled.match(resultado)) {
      limpiarBorrador();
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
        <div className={estilos.celdaProducto}>
          <span className={estilos.nombreProducto}>{producto.nombre}</span>
          <span className={estilos.idProducto}>Producto #{producto.id}</span>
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
          Mis <em>productos</em> y stock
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
            deshabilitado={guardando}
            ayuda="Las unidades se descuentan al confirmar cada pedido."
          />

          {mensajeFormulario !== null && (
            <MensajeError
              variante={errorLocal !== null ? 'error' : varianteDesdeCodigo(codigoFormulario)}
              mensaje={mensajeFormulario}
            />
          )}

          <Boton type="submit" cargando={guardando} textoCargando="Guardando..." anchoCompleto>
            {editando ? 'Guardar cambios' : 'Agregar producto'}
          </Boton>
        </form>

        <div className={estilos.listado}>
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
              titulo="Todavía no cargaste productos."
              descripcion="Usá el formulario para agregar tu primera pieza al catálogo y empezar a recibir pedidos."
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
