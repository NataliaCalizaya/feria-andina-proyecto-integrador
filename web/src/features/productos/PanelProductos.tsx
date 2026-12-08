import { useEffect, useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  listarProductos,
  type Producto,
} from './productosSlice';
import styles from './PanelProductos.module.css';

const formatoPesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function PanelProductos() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const { items, estado, error } = useAppSelector((state) => state.productos);

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState('');
  const [precioTexto, setPrecioTexto] = useState('');
  const [stockTexto, setStockTexto] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  useEffect(() => {
    if (token !== null) {
      void dispatch(listarProductos({ token }));
    }
  }, [dispatch, token]);

  const cargando = estado === 'cargando';
  const mensajeError = errorLocal ?? error;

  function limpiarFormulario(): void {
    setEditandoId(null);
    setNombre('');
    setPrecioTexto('');
    setStockTexto('');
    setErrorLocal(null);
  }

  function iniciarEdicion(producto: Producto): void {
    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setPrecioTexto(String(producto.precio));
    setStockTexto(String(producto.stock));
    setErrorLocal(null);
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (token === null) {
      return;
    }

    const nombreLimpio = nombre.trim();
    const precio = Number(precioTexto);
    const stock = Number(stockTexto);

    if (
      nombreLimpio.length === 0 ||
      precioTexto.trim() === '' ||
      stockTexto.trim() === '' ||
      !Number.isInteger(precio) ||
      precio < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setErrorLocal(
        'Completá nombre, precio y stock con valores enteros mayores o iguales a 0.',
      );
      return;
    }

    setErrorLocal(null);

    if (editandoId === null) {
      const resultado = await dispatch(
        crearProducto({
          token,
          datos: { nombre: nombreLimpio, precio, stock },
        }),
      );
      if (crearProducto.fulfilled.match(resultado)) {
        limpiarFormulario();
      }
      return;
    }

    const resultado = await dispatch(
      actualizarProducto({
        token,
        id: editandoId,
        datos: { nombre: nombreLimpio, precio, stock },
      }),
    );
    if (actualizarProducto.fulfilled.match(resultado)) {
      limpiarFormulario();
    }
  }

  function manejarEliminacion(id: number): void {
    if (token === null) {
      return;
    }
    void dispatch(eliminarProducto({ token, id }));
  }

  return (
    <section
      className={styles.panel}
      aria-labelledby="titulo-gestion-productos"
    >
      <h3 id="titulo-gestion-productos" className={styles.titulo}>
        Mis productos y stock
      </h3>

      <form className={styles.formulario} onSubmit={manejarEnvio} noValidate>
        <div className={styles.campo}>
          <label htmlFor="prod-nombre" className={styles.etiqueta}>
            Nombre del producto
          </label>
          <input
            id="prod-nombre"
            name="nombre"
            type="text"
            className={styles.entrada}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Poncho de lana de llama"
            disabled={cargando}
            required
          />
        </div>

        <div className={styles.campo}>
          <label htmlFor="prod-precio" className={styles.etiqueta}>
            Precio (ARS)
          </label>
          <input
            id="prod-precio"
            name="precio"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            className={styles.entrada}
            value={precioTexto}
            onChange={(e) => setPrecioTexto(e.target.value)}
            placeholder="85000"
            disabled={cargando}
            required
          />
        </div>

        <div className={styles.campo}>
          <label htmlFor="prod-stock" className={styles.etiqueta}>
            Stock disponible
          </label>
          <input
            id="prod-stock"
            name="stock"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            className={styles.entrada}
            value={stockTexto}
            onChange={(e) => setStockTexto(e.target.value)}
            placeholder="10"
            disabled={cargando}
            required
          />
        </div>

        {mensajeError !== null && (
          <p role="alert" className={styles.alerta}>
            {mensajeError}
          </p>
        )}

        <div className={styles.accionesForm}>
          <button
            type="submit"
            className={styles.botonPrimario}
            disabled={cargando}
          >
            {editandoId === null ? 'Agregar producto' : 'Guardar cambios'}
          </button>

          {editandoId !== null && (
            <button
              type="button"
              className={styles.botonSecundario}
              onClick={limpiarFormulario}
              disabled={cargando}
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      {cargando && (
        <p role="status" className={styles.estado}>
          Actualizando catálogo...
        </p>
      )}

      {items.length === 0 && !cargando ? (
        <p className={styles.vacio}>Todavía no cargaste productos.</p>
      ) : (
        <ul className={styles.lista}>
          {items.map((producto) => (
            <li key={producto.id} className={styles.item}>
              <article className={styles.tarjetaProducto}>
                <div className={styles.infoProducto}>
                  <h4 className={styles.nombreProducto}>{producto.nombre}</h4>
                  <p className={styles.detalleProducto}>
                    {formatoPesos.format(producto.precio)} ·{' '}
                    {producto.stock === 0 ? (
                      <strong className={styles.sinStock}>Sin stock</strong>
                    ) : (
                      <span>Stock: {producto.stock}</span>
                    )}
                  </p>
                </div>

                <div className={styles.accionesItem}>
                  <button
                    type="button"
                    className={styles.botonSecundario}
                    onClick={() => iniciarEdicion(producto)}
                    disabled={cargando}
                  >
                    Editar {producto.nombre}
                  </button>
                  <button
                    type="button"
                    className={styles.botonPeligro}
                    onClick={() => manejarEliminacion(producto.id)}
                    disabled={cargando}
                  >
                    Dar de baja {producto.nombre}
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
