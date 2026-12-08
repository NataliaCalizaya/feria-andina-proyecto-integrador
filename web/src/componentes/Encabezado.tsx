import { cx } from '../utilidades/clases';
import type { UsuarioAutenticado } from '../dominio';
import type { Vista } from '../navegacion';
import { Boton } from './Boton';
import estilos from './Encabezado.module.css';

interface EnlaceNavegacion {
  texto: string;
  hash: string;
  activo: boolean;
}

function enlacesDe(usuario: UsuarioAutenticado | null, vista: Vista): EnlaceNavegacion[] {
  if (usuario === null) {
    return [];
  }

  if (usuario.rol === 'cooperativa') {
    const enPedido =
      vista.nombre === 'cooperativa-pedidos' || vista.nombre === 'cooperativa-pedido';
    return [
      {
        texto: 'Inicio',
        hash: '#/cooperativa',
        activo: vista.nombre === 'cooperativa-inicio',
      },
      {
        texto: 'Productos',
        hash: '#/cooperativa/productos',
        activo: vista.nombre === 'cooperativa-productos',
      },
      { texto: 'Pedidos', hash: '#/cooperativa/pedidos', activo: enPedido },
      {
        texto: 'Ventas',
        hash: '#/cooperativa/ventas',
        activo: vista.nombre === 'cooperativa-ventas',
      },
    ];
  }

  const enPedido =
    vista.nombre === 'comprador-pedidos' || vista.nombre === 'comprador-pedido';
  return [
    {
      texto: 'Catálogo',
      hash: '#/comprador',
      activo: vista.nombre === 'comprador-catalogo',
    },
    { texto: 'Mis pedidos', hash: '#/comprador/pedidos', activo: enPedido },
  ];
}

export interface EncabezadoProps {
  usuario: UsuarioAutenticado | null;
  vista: Vista;
  cantidadCarrito: number;
  onAbrirCarrito: () => void;
  onCerrarSesion: () => void;
}

export function Encabezado({
  usuario,
  vista,
  cantidadCarrito,
  onAbrirCarrito,
  onCerrarSesion,
}: EncabezadoProps) {
  const enlaces = enlacesDe(usuario, vista);
  const marcaHash = usuario === null ? '#/login' : enlaces[0]?.hash ?? '#/login';

  return (
    <header className={estilos.encabezado}>
      <p className={estilos.aviso}>
        Artesanía hecha a mano por cooperativas de la puna y los valles
      </p>

      <div className={estilos.barra}>
        <a className={estilos.marca} href={marcaHash}>
          Feria Andina
        </a>

        {enlaces.length > 0 && (
          <nav className={estilos.navegacion} aria-label="Navegación principal">
            {enlaces.map((enlace) => (
              <a
                key={enlace.hash}
                href={enlace.hash}
                className={cx(estilos.enlace, enlace.activo ? estilos.activo : undefined)}
                aria-current={enlace.activo ? 'page' : undefined}
              >
                {enlace.texto}
              </a>
            ))}
          </nav>
        )}

        <div className={estilos.cuenta}>
          {usuario !== null && (
            <p className={estilos.sesion}>
              <span className={estilos.correo}>{usuario.email}</span>
              <span className={estilos.rol}>{usuario.rol}</span>
            </p>
          )}

          {usuario !== null && usuario.rol === 'comprador' && (
            <Boton
              variante="secundario"
              tamano="compacto"
              onClick={onAbrirCarrito}
              aria-label={`Carrito de compras, ${cantidadCarrito} ${
                cantidadCarrito === 1 ? 'producto' : 'productos'
              }`}
            >
              Carrito ({cantidadCarrito})
            </Boton>
          )}

          {usuario !== null && (
            <Boton variante="fantasma" tamano="compacto" onClick={onCerrarSesion}>
              Cerrar sesión
            </Boton>
          )}
        </div>
      </div>
    </header>
  );
}
