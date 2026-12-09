import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  iniciarSesionComo,
  renderizarApp,
  respuestaJson,
  sesionCooperativa,
} from '../ayudas';

function mesActualIso(): string {
  const ahora = new Date();
  return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
}

describe('Panel de inicio de cooperativa (KPIs, accesos rápidos y últimos pedidos)', () => {
  it('muestra KPIs en vivo, accesos directos, últimos pedidos y permite descartar el recordatorio', async () => {
    const mesActual = mesActualIso();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url === '/api/auth/login') {
        return sesionCooperativa();
      }
      if (url.startsWith('/api/productos')) {
        return respuestaJson({
          productos: [
            { id: 1, cooperativaId: 1, nombre: 'Poncho', precio: 85000, stock: 8, imagenUrl: null },
            { id: 2, cooperativaId: 1, nombre: 'Camino', precio: 32000, stock: 2, imagenUrl: null },
            { id: 3, cooperativaId: 1, nombre: 'Vasija', precio: 28000, stock: 0, imagenUrl: null },
          ],
          pagina: 1,
          limite: 50,
        });
      }
      if (url.startsWith('/api/pedidos')) {
        return respuestaJson({
          pedidos: [
            {
              id: 21,
              cooperativaId: 1,
              compradorId: 7,
              estado: 'recibido',
              creadoEn: `${mesActual}-08T12:00:00.000Z`,
              items: [],
              total: 85000,
            },
            {
              id: 22,
              cooperativaId: 1,
              compradorId: 8,
              estado: 'entregado',
              creadoEn: `${mesActual}-07T10:00:00.000Z`,
              items: [],
              total: 120000,
            },
          ],
          pagina: 1,
          limite: 20,
        });
      }
      if (url.startsWith('/api/ventas/resumen')) {
        return respuestaJson({
          resumen: {
            mesFiltro: null,
            totalUnidades: 4,
            totalMonto: 425000,
            porProducto: [],
            porMes: [
              {
                mes: mesActual,
                pedidosEntregados: 2,
                unidadesVendidas: 4,
                montoTotal: 425000,
              },
            ],
          },
        });
      }
      return respuestaJson({ error: 'No encontrado' }, 404);
    });

    renderizarApp();
    iniciarSesionComo('coop@feriaandina.org', 'coop1234');

    await waitFor(() => {
      expect(screen.getByText('1 sin stock')).toBeInTheDocument();
    });

    expect(screen.getByText('1 stock bajo')).toBeInTheDocument();
    expect(screen.getByText('1 por preparar')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Cargar producto' })).toHaveAttribute(
      'href',
      '#/cooperativa/productos',
    );
    expect(screen.getByRole('link', { name: 'Preparar pendientes' })).toHaveAttribute(
      'href',
      '#/cooperativa/pedidos',
    );
    expect(screen.getByText(/425\.000/)).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Últimos pedidos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedido #21' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedido #22' })).toBeInTheDocument();

    const botonCerrar = screen.getByRole('button', { name: 'Cerrar recordatorio' });
    fireEvent.click(botonCerrar);
    expect(
      screen.queryByRole('button', { name: 'Cerrar recordatorio' }),
    ).not.toBeInTheDocument();
  });
});
