import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { iniciarSesion } from './authSlice';
import styles from './LoginForm.module.css';

const EMAIL_BASICO_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const dispatch = useAppDispatch();
  const { estado, error } = useAppSelector((state) => state.auth);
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
    <section
      className={styles.tarjeta}
      aria-labelledby="titulo-login-feria-andina"
    >
      <h2 id="titulo-login-feria-andina" className={styles.titulo}>
        Ingresar a Feria Andina
      </h2>
      <p className={styles.descripcion}>
        Usá tu cuenta de cooperativa o comprador para gestionar catálogo y
        pedidos.
      </p>

      <form className={styles.formulario} onSubmit={manejarEnvio} noValidate>
        <div className={styles.campo}>
          <label htmlFor="auth-email" className={styles.etiqueta}>
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            className={styles.entrada}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="coop@feriaandina.org"
            disabled={cargando}
            required
          />
        </div>

        <div className={styles.campo}>
          <label htmlFor="auth-password" className={styles.etiqueta}>
            Contraseña
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete="current-password"
            className={styles.entrada}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={cargando}
            required
          />
        </div>

        {mensajeError !== null && (
          <p role="alert" className={styles.alerta}>
            {mensajeError}
          </p>
        )}

        {cargando && (
          <p role="status" className={styles.estado}>
            Verificando credenciales...
          </p>
        )}

        <button type="submit" className={styles.boton} disabled={cargando}>
          {cargando ? 'Ingresando...' : 'Iniciar sesión'}
        </button>
      </form>
    </section>
  );
}
