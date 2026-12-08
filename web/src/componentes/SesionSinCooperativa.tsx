import { Boton } from './Boton';
import { EstadoVacio } from './EstadoVacio';
import { MensajeError } from './MensajeError';
import estilos from './SesionSinCooperativa.module.css';

export interface SesionSinCooperativaProps {
  onReintentar: () => void;
  onCerrarSesion: () => void;
}

/**
 * Pantalla específica para cuentas de cooperativa sin cooperativa asociada
 * (la API responde 403 en ese caso).
 */
export function SesionSinCooperativa({
  onReintentar,
  onCerrarSesion,
}: SesionSinCooperativaProps) {
  return (
    <section className={estilos.bloque} aria-labelledby="titulo-sin-cooperativa">
      <h1 id="titulo-sin-cooperativa" className={estilos.titulo}>
        Tu cuenta aún no tiene una <em>cooperativa</em> asociada
      </h1>
      <MensajeError
        variante="permisos"
        mensaje="Esta cuenta de cooperativa no tiene una cooperativa asignada, por eso no podemos mostrar el panel. Pedile al administrador que asocie tu cuenta y volvé a intentar."
      />
      <EstadoVacio
        titulo="Sin datos para mostrar"
        descripcion="Cuando tu cuenta tenga una cooperativa asociada vas a poder administrar productos, pedidos y ventas."
        accion={
          <div className={estilos.acciones}>
            <Boton variante="primario" onClick={onReintentar}>
              Reintentar
            </Boton>
            <Boton variante="secundario" onClick={onCerrarSesion}>
              Cerrar sesión
            </Boton>
          </div>
        }
      />
    </section>
  );
}
