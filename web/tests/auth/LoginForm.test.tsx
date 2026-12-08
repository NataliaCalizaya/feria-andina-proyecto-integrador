import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { crearStore } from '../../src/store';

describe('RF1 · Pantalla de login', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra alerta si se intenta enviar el formulario vacío', () => {
    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Completá tu email y contraseña para ingresar.',
    );
  });

  it('muestra alerta si el formato del email es inválido', () => {
    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
      target: { value: 'correo-invalido' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'coop1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ingresá un email válido.',
    );
  });

  it('inicia sesión como cooperativa, redirige a su panel y permite cerrar sesión', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token: 'token-demo',
            usuario: {
              id: 1,
              email: 'coop@feriaandina.org',
              rol: 'cooperativa',
              cooperativaId: 1,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ productos: [], pagina: 1, limite: 20 }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ pedidos: [], pagina: 1, limite: 20 }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            resumen: {
              mesFiltro: null,
              totalUnidades: 0,
              totalMonto: 0,
              porProducto: [],
              porMes: [],
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
      target: { value: 'coop@feriaandina.org' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'coop1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Panel de Cooperativa' }),
      ).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/cooperativa');
    expect(screen.getByRole('status')).toHaveTextContent(
      'coop@feriaandina.org',
    );
    expect(screen.getByRole('status')).toHaveTextContent('cooperativa');

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(
      screen.getByRole('heading', { name: 'Ingresar a Feria Andina' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/login');
  });

  it('inicia sesión como comprador y redirige a su catálogo', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token: 'token-comprador',
            usuario: {
              id: 2,
              email: 'comprador@feriaandina.org',
              rol: 'comprador',
              cooperativaId: null,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ productos: [], pagina: 1, limite: 20 }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ pedidos: [], pagina: 1, limite: 20 }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            resumen: {
              mesFiltro: null,
              totalUnidades: 0,
              totalMonto: 0,
              porProducto: [],
              porMes: [],
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
      target: { value: 'comprador@feriaandina.org' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'compra1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Catálogo de Comprador' }),
      ).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/comprador');
  });

  it('muestra el mensaje de error devuelto por la API con role="alert"', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Credenciales inválidas.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
      target: { value: 'coop@feriaandina.org' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'incorrecta' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Credenciales inválidas.',
      );
    });
  });
});
