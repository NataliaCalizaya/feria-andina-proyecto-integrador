import type { UsuarioAutenticado } from '../../dominio';
import { formatearMoneda } from '../../utilidades/formato';
import estilos from './InicioCooperativa.module.css';

const ACCESOS = [
  {
    hash: '#/cooperativa/productos',
    titulo: 'Productos y stock',
    descripcion:
      'Cargá piezas, actualizá precios y controlá las unidades disponibles antes de que se agoten.',
  },
  {
    hash: '#/cooperativa/pedidos',
    titulo: 'Pedidos recibidos',
    descripcion:
      'Revisá los pedidos de los compradores y avanzá el estado de recibido a preparado y entregado.',
  },
  {
    hash: '#/cooperativa/ventas',
    titulo: 'Ventas',
    descripcion:
      'Consultá totales por producto y por mes, y filtrá los resultados por período.',
  },
] as const;

const VALOR_PIEZA_EJEMPLO = 85000;

export interface InicioCooperativaProps {
  usuario: UsuarioAutenticado;
}

export function InicioCooperativa({ usuario }: InicioCooperativaProps) {
  return (
    <section className={estilos.pagina} aria-labelledby="titulo-inicio-cooperativa">
      <header className={estilos.encabezado}>
        <p className={estilos.sobreTitulo}>Panel de cooperativa</p>
        <h1 id="titulo-inicio-cooperativa" className={estilos.titulo}>
          Tu cooperativa, <em>en orden</em>
        </h1>
        <p className={estilos.descripcion}>
          Gestioná el catálogo, seguí los pedidos y revisá las ventas entregadas desde
          un solo lugar. La sesión está activa como <strong>{usuario.email}</strong>
          {usuario.cooperativaId !== null ? ` (cooperativa #${usuario.cooperativaId})` : ''}.
        </p>
      </header>

      <div className={estilos.accesos}>
        {ACCESOS.map((acceso) => (
          <a key={acceso.hash} className={estilos.acceso} href={acceso.hash}>
            <h2 className={estilos.accesoTitulo}>{acceso.titulo}</h2>
            <p className={estilos.accesoDescripcion}>{acceso.descripcion}</p>
            <span className={estilos.accesoEnlace} aria-hidden="true">
              Ir a la sección →
            </span>
          </a>
        ))}
      </div>

      <aside className={estilos.nota} aria-label="Ayuda de stock">
        <p className={estilos.notaEtiqueta}>Recordatorio</p>
        <p className={estilos.notaTexto}>
          Cada pedido confirmado descuenta stock de forma segura. Si un comprador pide
          más unidades de las disponibles, la API responde con un conflicto y el pedido
          no se descuenta. El precio de referencia se muestra en pesos argentinos, por
          ejemplo {formatearMoneda(VALOR_PIEZA_EJEMPLO)}.
        </p>
      </aside>
    </section>
  );
}
