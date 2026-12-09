import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  completarCredenciales,
  enviarLogin,
  renderizarApp,
  respuestaJson,
  sesionComprador,
  sesionCooperativa,
} from '../ayudas';

describe('RF1 · Pantalla de login y sesión', () => {
  it('muestra alerta si se intenta enviar el formulario vacío', () => {
    renderizarApp();

    enviarLogin();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Completá tu email y contraseña para ingresar.',
    );
  });

  it('muestra alerta si el formato del email es inválido', () => {
    renderizarApp();

    completarCredenciales('correo-invalido', 'coop1234');
    enviarLogin();

    expect(screen.getByRole('alert')).toHaveTextContent('Ingresá un email válido.');
  });

  it('inicia sesión como cooperativa, redirige a su panel y permite cerrar sesión', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 50 }))
      .mockResolvedValueOnce(respuestaJson({ pedidos: [], pagina: 1, limite: 20 }))
      .mockResolvedValueOnce(
        respuestaJson({
          resumen: {
            mesFiltro: null,
            totalUnidades: 0,
            totalMonto: 0,
            porProducto: [],
            porMes: [],
          },
        }),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Tu cooperativa, en orden' }),
      ).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/cooperativa');
    expect(screen.getAllByText('coop@feriaandina.org').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(
      screen.getByRole('heading', { name: 'Ingresá a Feria Andina' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/login');
    expect(window.localStorage.getItem('feria-andina.token')).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it('inicia sesión como comprador y redirige al catálogo', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionComprador())
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 12 }))
      .mockResolvedValueOnce(respuestaJson({ cooperativas: [] }));

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Catálogo de artesanías' }),
      ).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/comprador');
    expect(
      screen.getByRole('button', { name: /Carrito de compras, 0 productos/ }),
    ).toBeInTheDocument();
  });

  it('envía a un comprador al catálogo aunque intente abrir el panel de cooperativa', async () => {
    window.location.hash = '#/cooperativa/productos';
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionComprador())
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 12 }))
      .mockResolvedValueOnce(respuestaJson({ cooperativas: [] }));

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Catálogo de artesanías' }),
      ).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/comprador');
  });

  it('muestra el mensaje de error devuelto por la API con role="alert"', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      respuestaJson({ error: 'Credenciales inválidas.' }, 401),
    );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'incorrecta');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Credenciales inválidas.');
    });
  });

  it('restaura la sesión guardada validando el token contra /api/auth/me', async () => {
    window.localStorage.setItem('feria-andina.token', 'token-guardado');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        respuestaJson({
          usuario: {
            id: 1,
            email: 'coop@feriaandina.org',
            rol: 'cooperativa',
            cooperativaId: 1,
          },
        }),
      )
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 50 }))
      .mockResolvedValueOnce(respuestaJson({ pedidos: [], pagina: 1, limite: 20 }))
      .mockResolvedValueOnce(
        respuestaJson({
          resumen: {
            mesFiltro: null,
            totalUnidades: 0,
            totalMonto: 0,
            porProducto: [],
            porMes: [],
          },
        }),
      );

    renderizarApp();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Tu cooperativa, en orden' }),
      ).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-guardado' },
      }),
    );
  });

  it('limpia la sesión local cuando el token guardado ya no es válido', async () => {
    window.localStorage.setItem('feria-andina.token', 'token-vencido');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      respuestaJson({ error: 'Tu sesión expiró. Volvé a iniciar sesión.' }, 401),
    );

    renderizarApp();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Ingresá a Feria Andina' }),
      ).toBeInTheDocument();
    });
    expect(window.localStorage.getItem('feria-andina.token')).toBeNull();
    expect(window.location.hash).toBe('#/login');
    expect(screen.getByRole('alert')).toHaveTextContent('Tu sesión expiró.');
  });

  it('muestra una pantalla específica si la cooperativa no tiene cooperativa asociada', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(sesionCooperativa(null));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: /Tu cuenta aún no tiene una cooperativa asociada/,
        }),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument();
  });

  it('permite alternar la visibilidad de la contraseña', () => {
    renderizarApp();

    const campoPassword = screen.getByLabelText('Contraseña');
    expect(campoPassword).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campoPassword).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(campoPassword).toHaveAttribute('type', 'password');
  });

  it('muestra la ayuda de recuperación al hacer clic en "¿Olvidaste tu contraseña?"', () => {
    renderizarApp();

    fireEvent.click(
      screen.getByRole('button', { name: '¿Olvidaste tu contraseña?' }),
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      /contactá a la administración de Feria Andina/i,
    );
  });

  it('permite cambiar a "Crear usuario nuevo" y registrar un comprador', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        respuestaJson(
          {
            token: 'token-nuevo',
            usuario: {
              id: 9,
              email: 'nuevo@feriaandina.org',
              rol: 'comprador',
              cooperativaId: null,
            },
          },
          201,
        ),
      )
      .mockResolvedValueOnce(
        respuestaJson({ productos: [], pagina: 1, limite: 12 }),
      )
      .mockResolvedValueOnce(respuestaJson({ cooperativas: [] }));

    renderizarApp();

    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario nuevo' }));

    expect(
      screen.getByRole('heading', { name: 'Creá tu cuenta' }),
    ).toBeInTheDocument();

    completarCredenciales('nuevo@feriaandina.org', 'clave123');
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Catálogo de artesanías' }),
      ).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/auth/registro',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
