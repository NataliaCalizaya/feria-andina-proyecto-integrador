import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  completarCredenciales,
  enviarLogin,
  renderizarApp,
  respuestaJson,
} from '../ayudas';

function abrirVentas(): void {
  window.location.hash = '#/cooperativa/ventas';
}

function mockApiVentas(respuestaFiltrada: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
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

    if (url === '/api/ventas/resumen?mes=2026-12') {
      return respuestaJson({ resumen: respuestaFiltrada });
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
}

describe('RF5 · Panel de ventas (cooperativa)', () => {
  it('muestra totales por producto, por mes y permite filtrar por mes', async () => {
    abrirVentas();
    const fetchSpy = mockApiVentas({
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
    });

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Ventas por producto')).toBeInTheDocument();
    });

    expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    expect(screen.getByText('Camino de mesa')).toBeInTheDocument();
    expect(screen.getByText('2026-12')).toBeInTheDocument();
    expect(screen.getByText('2026-11')).toBeInTheDocument();
    expect(screen.getByText('Total vendido')).toBeInTheDocument();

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
    abrirVentas();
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

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByText('Todavía no registrás ventas entregadas.'),
      ).toBeInTheDocument();
    });
  });

  it('vuelve al resumen completo al quitar el filtro de mes', async () => {
    abrirVentas();
    const fetchSpy = mockApiVentas({
      mesFiltro: '2026-12',
      totalUnidades: 2,
      totalMonto: 170000,
      porProducto: [],
      porMes: [],
    });

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Ventas por producto')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Filtrar por mes (AAAA-MM)'), {
      target: { value: '2026-12' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar por mes' }));

    await waitFor(() => {
      expect(screen.queryByText('Camino de mesa')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Ver todos los meses' }));

    await waitFor(() => {
      expect(screen.getByText('Camino de mesa')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/ventas/resumen',
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-coop' },
      }),
    );
  });
});
