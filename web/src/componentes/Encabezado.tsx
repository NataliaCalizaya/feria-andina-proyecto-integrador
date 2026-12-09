import { cx } from '../utilidades/clases';
import type { UsuarioAutenticado } from '../dominio';
import type { Vista } from '../navegacion';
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

function EmblemaAndino() {
  return (
    <svg
      className={estilos.emblema}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 3L29 8H26V12H30L35 17V21H39L45 24L39 27H35V31L30 36H26V40H29L24 45L19 40H22V36H18L13 31V27H9L3 24L9 21H13V17L18 12H22V8H19L24 3Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M24 12L36 24L24 36L12 24L24 12Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M24 18L30 24L24 30L18 24L24 18Z" fill="currentColor" />
    </svg>
  );
}

function IconoCarrito() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H9.2a2 2 0 0 1-2-1.6L5.5 4H3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="20" r="1.4" fill="currentColor" />
      <circle cx="17.5" cy="20" r="1.4" fill="currentColor" />
    </svg>
  );
}

function IconoSalir() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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
  const inicialUsuario = usuario !== null ? usuario.email.charAt(0).toUpperCase() : '';

  return (
    <header className={estilos.encabezado}>
      <div className={estilos.barra}>
        <a className={estilos.marca} href={marcaHash}>
          <EmblemaAndino />
          <span className={estilos.nombreMarca}>Feria Andina</span>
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
            <div className={estilos.perfil}>
              <span className={estilos.avatar} aria-hidden="true">
                {inicialUsuario}
              </span>
              <p className={estilos.sesion}>
                <span className={estilos.correo}>{usuario.email}</span>
                <span className={estilos.rol}>{usuario.rol}</span>
              </p>
            </div>
          )}

          {usuario !== null && usuario.rol === 'comprador' && (
            <button
              type="button"
              className={estilos.botonCarrito}
              onClick={onAbrirCarrito}
              aria-label={`Carrito de compras, ${cantidadCarrito} ${
                cantidadCarrito === 1 ? 'producto' : 'productos'
              }`}
            >
              <IconoCarrito />
              <span>Carrito</span>
              <span className={estilos.contador}>{cantidadCarrito}</span>
            </button>
          )}

          {usuario !== null && (
            <button
              type="button"
              className={estilos.botonSalir}
              onClick={onCerrarSesion}
            >
              <IconoSalir />
              <span>Cerrar sesión</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
