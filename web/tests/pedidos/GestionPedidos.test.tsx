import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { crearStore } from '../../src/store';

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockLoginCooperativa(): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    respuestaJson({
      token: 'token-coop',
      usuario: {
        id: 1,
        email: 'coop@feriaandina.org',
        rol: 'cooperativa',
        cooperativaId: 1,
      },
    }),
  );
}

describe('RF4 - Gestión de estado de pedidos (cooperativa)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra pedidos, estado actual y solo la acción siguiente', async () => {
    mockLoginCooperativa();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy
      .mockResolvedValueOnce(
        respuestaJson({ productos: [], pagina: 1, limite: 20 }),
      )
      .mockResolvedValueOnce(
        respuestaJson({
          pedidos: [
            {
              id: 10,
              cooperativaId: 1,
              compradorId: 7,
              estado: 'recibido',
              creadoEn: '2026-12-07T23:30:00.000Z',
              items: [
                {
                  id: 1,
                  productoId: 1,
                  nombre: 'Poncho de llama',
                  cantidad: 2,
                  precioUnitario: 85000,
                  subtotal: 170000,
                },
              ],
              total: 170000,
            },
            {
              id: 11,
              cooperativaId: 1,
              compradorId: 8,
              estado: 'entregado',
              creadoEn: '2026-12-07T23:35:00.000Z',
              items: [
                {
                  id: 2,
                  productoId: 2,
                  nombre: 'Camino de mesa',
                  cantidad: 1,
                  precioUnitario: 30000,
                  subtotal: 30000,
                },
              ],
              total: 30000,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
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
      )
      .mockResolvedValueOnce(
        respuestaJson({
          pedido: {
            id: 10,
            cooperativaId: 1,
            compradorId: 7,
            estado: 'preparado',
            creadoEn: '2026-12-07T23:30:00.000Z',
            items: [
              {
                id: 1,
                productoId: 1,
                nombre: 'Poncho de llama',
                cantidad: 2,
                precioUnitario: 85000,
                subtotal: 170000,
              },
            ],
            total: 170000,
          },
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
      target: { value: 'coop1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Pedido #10')).toBeInTheDocument();
    });

    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Marcar como preparado' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Marcar como entregado' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Pedido entregado.')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como preparado' }),
    );

    await waitFor(() => {
      expect(screen.getByText('Preparado')).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Marcar como entregado' }),
    ).toBeInTheDocument();

    const llamadaPatch = fetchSpy.mock.calls.find(
      ([url, init]) =>
        String(url) === '/api/pedidos/10/estado' &&
        (init as RequestInit | undefined)?.method === 'PATCH',
    );
    expect(llamadaPatch).toBeDefined();
  });

  it('muestra error cuando falla el cambio de estado', async () => {
    mockLoginCooperativa();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy
      .mockResolvedValueOnce(
        respuestaJson({ productos: [], pagina: 1, limite: 20 }),
      )
      .mockResolvedValueOnce(
        respuestaJson({
          pedidos: [
            {
              id: 5,
              cooperativaId: 1,
              compradorId: 3,
              estado: 'recibido',
              creadoEn: '2026-12-07T23:30:00.000Z',
              items: [],
              total: 1000,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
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
      )
      .mockResolvedValueOnce(
        respuestaJson({ error: 'No se puede cambiar el estado.' }, 409),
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
      expect(screen.getByText('Pedido #5')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como preparado' }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'No se puede cambiar el estado.',
      );
    });
    expect(screen.getByText('Recibido')).toBeInTheDocument();
  });
});
