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

describe('RF5 · Panel de ventas (cooperativa)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra totales por producto, por mes y permite filtrar por mes', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = typeof input === 'string' ? input : input.toString();

        if (url === '/api/auth/login') {
          return respuestaJson({
            token: 'token-coop',
            usuario: {
              id: 1,
              email: 'coop@feriaandina.org',
              rol: 'cooperativa',
              cooperativaId: 1,
            },
          });
        }

        if (url === '/api/productos') {
          return respuestaJson({ productos: [], pagina: 1, limite: 20 });
        }

        if (url === '/api/pedidos') {
          return respuestaJson({ pedidos: [], pagina: 1, limite: 20 });
        }

        if (url === '/api/ventas/resumen?mes=2026-12') {
          return respuestaJson({
            resumen: {
              mesFiltro: '2026-12',
              totalUnidades: 2,
              totalMonto: 170000,
              porProducto: [
                {
                  productoId: 1,
                  nombre: 'Poncho de llama',
                  unidadesVendidas: 2,
                  montoTotal: 170000,
                },
              ],
              porMes: [
                {
                  mes: '2026-12',
                  pedidosEntregados: 1,
                  unidadesVendidas: 2,
                  montoTotal: 170000,
                },
              ],
            },
          });
        }

        if (url === '/api/ventas/resumen') {
          return respuestaJson({
            resumen: {
              mesFiltro: null,
              totalUnidades: 5,
              totalMonto: 260000,
              porProducto: [
                {
                  productoId: 1,
                  nombre: 'Poncho de llama',
                  unidadesVendidas: 2,
                  montoTotal: 170000,
                },
                {
                  productoId: 2,
                  nombre: 'Camino de mesa',
                  unidadesVendidas: 3,
                  montoTotal: 90000,
                },
              ],
              porMes: [
                {
                  mes: '2026-12',
                  pedidosEntregados: 1,
                  unidadesVendidas: 2,
                  montoTotal: 170000,
                },
                {
                  mes: '2026-11',
                  pedidosEntregados: 1,
                  unidadesVendidas: 3,
                  montoTotal: 90000,
                },
              ],
            },
          });
        }

        return respuestaJson({ error: 'No mockeado' }, 404);
      });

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
      expect(screen.getByText('Ventas por producto')).toBeInTheDocument();
    });

    expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    expect(screen.getByText('Camino de mesa')).toBeInTheDocument();
    expect(screen.getByText('2026-12')).toBeInTheDocument();
    expect(screen.getByText('2026-11')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filtrar por mes (AAAA-MM)'), {
      target: { value: '2026-12' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar por mes' }));

    await waitFor(() => {
      expect(screen.queryByText('2026-11')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/ventas/resumen?mes=2026-12',
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-coop' },
      }),
    );
  });

  it('muestra mensaje vacío cuando la cooperativa aún no tiene ventas entregadas', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url === '/api/auth/login') {
        return respuestaJson({
          token: 'token-coop',
          usuario: {
            id: 1,
            email: 'coop@feriaandina.org',
            rol: 'cooperativa',
            cooperativaId: 1,
          },
        });
      }
      if (url === '/api/productos') {
        return respuestaJson({ productos: [], pagina: 1, limite: 20 });
      }
      if (url === '/api/pedidos') {
        return respuestaJson({ pedidos: [], pagina: 1, limite: 20 });
      }
      if (url === '/api/ventas/resumen') {
        return respuestaJson({
          resumen: {
            mesFiltro: null,
            totalUnidades: 0,
            totalMonto: 0,
            porProducto: [],
            porMes: [],
          },
        });
      }
      return respuestaJson({ error: 'No mockeado' }, 404);
    });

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
        screen.getByText('Todavía no registrás ventas entregadas.'),
      ).toBeInTheDocument();
    });
  });
});
