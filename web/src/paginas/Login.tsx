import { useState, type FormEvent } from 'react';
import { Boton } from '../componentes/Boton';
import { Campo } from '../componentes/Campo';
import { MensajeError, varianteDesdeCodigo } from '../componentes/MensajeError';
import { useAppDispatch, useAppSelector } from '../hooks';
import { iniciarSesion } from '../features/auth/authSlice';
import estilos from './Login.module.css';

const EMAIL_BASICO_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Login() {
  const dispatch = useAppDispatch();
  const { estado, error, codigoError } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  const cargando = estado === 'cargando';
  const mensajeError = errorLocal ?? error;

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

    setErrorLocal(null);
    void dispatch(iniciarSesion({ email: emailLimpio, password }));
  }

  return (
    <section className={estilos.bloque} aria-labelledby="titulo-login">
      <p className={estilos.sobreTitulo}>Cooperativa artesanal andina</p>
      <h1 id="titulo-login" className={estilos.titulo}>
        Ingresá a <em>Feria Andina</em>
      </h1>
      <p className={estilos.descripcion}>
        Usá tu cuenta de cooperativa o comprador para gestionar catálogo, pedidos y
        ventas.
      </p>

      <form className={estilos.formulario} onSubmit={manejarEnvio} noValidate>
        <Campo
          id="auth-email"
          etiqueta="Email"
          tipo="email"
          valor={email}
          alCambiar={setEmail}
          autoComplete="email"
          placeholder="coop@feriaandina.org"
          autoFocus
          requerido
          deshabilitado={cargando}
        />

        <Campo
          id="auth-password"
          etiqueta="Contraseña"
          tipo="password"
          valor={password}
          alCambiar={setPassword}
          autoComplete="current-password"
          placeholder="••••••••"
          requerido
          deshabilitado={cargando}
        />

        {mensajeError !== null && (
          <MensajeError
            mensaje={mensajeError}
            variante={errorLocal !== null ? 'error' : varianteDesdeCodigo(codigoError)}
          />
        )}

        <Boton
          type="submit"
          cargando={cargando}
          textoCargando="Ingresando..."
          anchoCompleto
        >
          Iniciar sesión
        </Boton>
      </form>

      <p className={estilos.nota}>
        El acceso se valida con las credenciales de tu cuenta. Si no recordás tus datos,
        contactá a la cooperativa.
      </p>
    </section>
  );
}
