import { useState, type FormEvent } from 'react';
import imagenArtesanias from '../assets/feria-andina-login.jpg';
import { MensajeError, varianteDesdeCodigo } from '../componentes/MensajeError';
import { useAppDispatch, useAppSelector } from '../hooks';
import {
  iniciarSesion,
  registrarUsuario,
  type RolUsuario,
} from '../features/auth/authSlice';
import estilos from './Login.module.css';

const EMAIL_BASICO_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LONGITUD = 6;

type ModoAuth = 'login' | 'registro';

function EmblemaAndino({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 3L29 8H26V12H30L35 17V21H39L45 24L39 27H35V31L30 36H26V40H29L24 45L19 40H22V36H18L13 31V27H9L3 24L9 21H13V17L18 12H22V8H19L24 3Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 12L36 24L24 36L12 24L24 12Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 18L30 24L24 30L18 24L24 18Z"
        fill="currentColor"
      />
    </svg>
  );
}

function IconoOjo({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M3 10.5C5.2 14 8.3 15.75 12 15.75C15.7 15.75 18.8 14 21 10.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M12 15.75V18.75M7.5 14.6L6 17.2M16.5 14.6L18 17.2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M2.5 12C4.6 8 8 6 12 6C16 6 19.4 8 21.5 12C19.4 16 16 18 12 18C8 18 4.6 16 2.5 12Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
    </svg>
  );
}

export function Login() {
  const dispatch = useAppDispatch();
  const { estado, error, codigoError } = useAppSelector((state) => state.auth);

  const [modo, setModo] = useState<ModoAuth>('login');
  const [rol, setRol] = useState<RolUsuario>('comprador');
  const [nombreCooperativa, setNombreCooperativa] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarAyudaOlvido, setMostrarAyudaOlvido] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  const cargando = estado === 'cargando';
  const mensajeError = errorLocal ?? error;

  function cambiarModo(nuevoModo: ModoAuth): void {
    setModo(nuevoModo);
    setErrorLocal(null);
    setMostrarAyudaOlvido(false);
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();

    const emailLimpio = email.trim();
    if (emailLimpio.length === 0 || password.length === 0) {
      setErrorLocal('Completá tu email y contraseña para ingresar.');
      return;
    }

    if (!EMAIL_BASICO_REGEX.test(emailLimpio)) {
      setErrorLocal('Ingresá un email válido.');
      return;
    }

    if (modo === 'registro') {
      if (password.length < PASSWORD_MIN_LONGITUD) {
        setErrorLocal(
          `La contraseña debe tener al menos ${PASSWORD_MIN_LONGITUD} caracteres.`,
        );
        return;
      }

      if (rol === 'cooperativa') {
        const coopLimpia = nombreCooperativa.trim();
        if (coopLimpia.length === 0) {
          setErrorLocal('Indicá el nombre de tu cooperativa para crear la cuenta.');
          return;
        }
        setErrorLocal(null);
        void dispatch(
          registrarUsuario({
            email: emailLimpio,
            password,
            rol,
            nombreCooperativa: coopLimpia,
          }),
        );
        return;
      }

      setErrorLocal(null);
      void dispatch(
        registrarUsuario({
          email: emailLimpio,
          password,
          rol,
        }),
      );
      return;
    }

    setErrorLocal(null);
    void dispatch(iniciarSesion({ email: emailLimpio, password }));
  }

  return (
    <div className={estilos.pantalla}>
      <aside className={estilos.panelEditorial} aria-label="Identidad de Feria Andina">
        <div className={estilos.tramaSuperior} aria-hidden="true" />

        <div className={estilos.editorialContenido}>
          <a href="#/login" className={estilos.marca} aria-label="Feria Andina">
            <EmblemaAndino className={estilos.iconoMarca} />
            <span className={estilos.textoMarca}>
              <span className={estilos.nombreMarca}>Feria Andina</span>
              <span className={estilos.subtituloMarca}>Cooperativa Artesanal</span>
            </span>
          </a>

          <figure className={estilos.marcoFoto}>
            <img
              src={imagenArtesanias}
              alt="Feria artesanal andina al aire libre con puestos de tejidos, productos locales y cerros de fondo"
              className={estilos.fotoEditorial}
            />
          </figure>

          <div className={estilos.copyEditorial}>
            <p className={estilos.lema}>
              Comercio justo directo con productores locales
            </p>
            <p className={estilos.sublema}>
              Catalogá tus piezas, gestioná pedidos y seguí tus ventas desde un
              mismo lugar, conectando cooperativas de la Puna y los Valles con
              compradores de todo el país.
            </p>
          </div>
        </div>

        <div className={estilos.guardaInferior} aria-hidden="true" />
      </aside>

      <section className={estilos.panelFormulario} aria-labelledby="titulo-login">
        <div className={estilos.tarjeta}>
          <div className={estilos.cabeceraTarjeta}>
            <EmblemaAndino className={estilos.emblemaTarjeta} />
            <p className={estilos.sobreTitulo}>Cooperativa artesanal andina</p>
            <h1 id="titulo-login" className={estilos.titulo}>
              {modo === 'login' ? 'Ingresá a Feria Andina' : 'Creá tu cuenta'}
            </h1>
            <p className={estilos.descripcion}>
              {modo === 'login'
                ? 'Usá tu cuenta de cooperativa o comprador para gestionar catálogo, pedidos y ventas.'
                : 'Registrate como comprador o cooperativa artesanal para operar en Feria Andina.'}
            </p>
          </div>

          <form className={estilos.formulario} onSubmit={manejarEnvio} noValidate>
            {modo === 'registro' && (
              <fieldset className={estilos.grupoRol}>
                <legend className={estilos.etiqueta}>Tipo de cuenta</legend>
                <div className={estilos.opcionesRol}>
                  <button
                    type="button"
                    className={
                      rol === 'comprador'
                        ? estilos.opcionRolActiva
                        : estilos.opcionRol
                    }
                    onClick={() => setRol('comprador')}
                    aria-pressed={rol === 'comprador'}
                    disabled={cargando}
                  >
                    Comprador
                  </button>
                  <button
                    type="button"
                    className={
                      rol === 'cooperativa'
                        ? estilos.opcionRolActiva
                        : estilos.opcionRol
                    }
                    onClick={() => setRol('cooperativa')}
                    aria-pressed={rol === 'cooperativa'}
                    disabled={cargando}
                  >
                    Cooperativa
                  </button>
                </div>
              </fieldset>
            )}

            {modo === 'registro' && rol === 'cooperativa' && (
              <div className={estilos.campo}>
                <label htmlFor="auth-cooperativa" className={estilos.etiqueta}>
                  Nombre de la cooperativa
                </label>
                <input
                  id="auth-cooperativa"
                  name="nombreCooperativa"
                  type="text"
                  className={estilos.entrada}
                  value={nombreCooperativa}
                  onChange={(evento) => setNombreCooperativa(evento.target.value)}
                  placeholder="Ej: Telares de Tilcara"
                  required
                  disabled={cargando}
                />
              </div>
            )}

            <div className={estilos.campo}>
              <label htmlFor="auth-email" className={estilos.etiqueta}>
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                className={estilos.entrada}
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                autoComplete="email"
                placeholder="coop@feriaandina.org"
                autoFocus
                required
                disabled={cargando}
              />
            </div>

            <div className={estilos.campo}>
              <label htmlFor="auth-password" className={estilos.etiqueta}>
                Contraseña
              </label>
              <div className={estilos.envolturaPassword}>
                <input
                  id="auth-password"
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  className={estilos.entradaPassword}
                  value={password}
                  onChange={(evento) => setPassword(evento.target.value)}
                  autoComplete={
                    modo === 'login' ? 'current-password' : 'new-password'
                  }
                  placeholder={
                    modo === 'login' ? '••••••••' : 'Mínimo 6 caracteres'
                  }
                  required
                  disabled={cargando}
                />
                <button
                  type="button"
                  className={estilos.botonOjo}
                  onClick={() => setMostrarPassword((previo) => !previo)}
                  title={
                    mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  aria-label={
                    mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  aria-pressed={mostrarPassword}
                  disabled={cargando}
                >
                  <IconoOjo visible={mostrarPassword} />
                </button>
              </div>
            </div>

            {modo === 'login' && (
              <div className={estilos.filaOlvido}>
                <button
                  type="button"
                  className={estilos.enlaceTexto}
                  onClick={() => setMostrarAyudaOlvido((previo) => !previo)}
                  aria-expanded={mostrarAyudaOlvido}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}

            {modo === 'login' && mostrarAyudaOlvido && (
              <p role="status" className={estilos.ayudaOlvido}>
                Si olvidaste tu contraseña, contactá a la administración de Feria
                Andina indicando el email de tu cuenta para restablecer tu acceso.
              </p>
            )}

            {mensajeError !== null && (
              <MensajeError
                mensaje={mensajeError}
                variante={
                  errorLocal !== null ? 'error' : varianteDesdeCodigo(codigoError)
                }
              />
            )}

            <button
              type="submit"
              className={estilos.botonPrincipal}
              disabled={cargando}
            >
              {cargando
                ? modo === 'login'
                  ? 'Ingresando...'
                  : 'Creando cuenta...'
                : modo === 'login'
                  ? 'Iniciar sesión'
                  : 'Crear cuenta'}
            </button>
          </form>

          <div className={estilos.cambioModo}>
            {modo === 'login' ? (
              <p className={estilos.textoCambioModo}>
                ¿No tenés cuenta?{' '}
                <button
                  type="button"
                  className={estilos.enlaceAccion}
                  onClick={() => cambiarModo('registro')}
                  disabled={cargando}
                >
                  Crear usuario nuevo
                </button>
              </p>
            ) : (
              <p className={estilos.textoCambioModo}>
                ¿Ya tenés cuenta?{' '}
                <button
                  type="button"
                  className={estilos.enlaceAccion}
                  onClick={() => cambiarModo('login')}
                  disabled={cargando}
                >
                  Iniciar sesión
                </button>
              </p>
            )}
          </div>

          <p className={estilos.nota}>
            El acceso se valida con las credenciales de tu cuenta. Si no recordás
            tus datos, contactá a la cooperativa.
          </p>
        </div>
      </section>
    </div>
  );
}
