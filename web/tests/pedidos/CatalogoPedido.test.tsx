import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  completarCredenciales,
  enviarLogin,
  renderizarApp,
  respuestaJson,
  sesionComprador,
} from '../ayudas';

function abrirCatalogo(): void {
  window.location.hash = '#/comprador';
}

describe('RF3 · Armado y confirmación de pedidos (comprador)', () => {
  it('permite armar pedido con teclado numérico, ver total y confirmar el pedido', async () => {
    abrirCatalogo();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionComprador())
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 5,
            },
            {
              id: 2,
              cooperativaId: 1,
              nombre: 'Camino de mesa',
              precio: 30000,
              stock: 0,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
      .mockResolvedValueOnce(respuestaJson({ cooperativas: [] }))
      .mockResolvedValueOnce(
        respuestaJson(
          {
            pedido: {
              id: 42,
              cooperativaId: 1,
              compradorId: 2,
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
          },
          201,
        ),
      )
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 3,
            },
            {
              id: 2,
              cooperativaId: 1,
              nombre: 'Camino de mesa',
              precio: 30000,
              stock: 0,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      );

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });

    expect(
      screen.getByRole('button', { name: 'Agregar Camino de mesa' }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Poncho de llama' }),
    );

    const campoCantidad = screen.getByLabelText('Cantidad de Poncho de llama');
    expect(campoCantidad).toHaveAttribute('inputmode', 'numeric');

    fireEvent.change(campoCantidad, { target: { value: '2' } });

    expect(screen.getByText(/Total del pedido:/)).toHaveTextContent('170.000');

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    await waitFor(() => {
      expect(screen.getByText(/Pedido #42 confirmado/)).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText('Stock: 3 unidades')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(5);
    expect(fetchSpy.mock.calls[3]?.[0]).toBe('/api/pedidos');
    expect(fetchSpy.mock.calls[3]?.[1]).toEqual(
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-comprador',
        },
      }),
    );
  });

  it('ante un 409 avisa que falta stock sin vaciar el pedido', async () => {
    abrirCatalogo();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionComprador())
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 2,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
      .mockResolvedValueOnce(respuestaJson({ cooperativas: [] }))
      .mockResolvedValueOnce(
        respuestaJson(
          {
            error:
              'Stock insuficiente para "Poncho de llama" (disponible: 2, solicitado: 4).',
          },
          409,
        ),
      );

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Poncho de llama' }),
    );
    const campoCantidad = screen.getByLabelText('Cantidad de Poncho de llama');
    fireEvent.change(campoCantidad, { target: { value: '4' } });

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Stock insuficiente/);
    });

    // El pedido NO se vació tras el 409: sigue el producto con cantidad 4 y el botón confirmar.
    expect(screen.getByLabelText('Cantidad de Poncho de llama')).toHaveValue(4);
    expect(
      screen.getByRole('button', { name: 'Confirmar pedido' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Total del pedido:/)).toHaveTextContent('340.000');
  });

  it('permite quitar productos del carrito', async () => {
    abrirCatalogo();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionComprador())
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 5,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
      .mockResolvedValueOnce(respuestaJson({ cooperativas: [] }));

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Poncho de llama' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Quitar Poncho de llama' }),
    );

    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
  });

  it('permite filtrar el catálogo por cooperativa y muestra el nombre real de cada cooperativa', async () => {
    abrirCatalogo();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/auth/login') {
          return sesionComprador();
        }
        if (url === '/api/cooperativas') {
          return respuestaJson({
            cooperativas: [
              { id: 1, nombre: 'Tejedoras del Valle', cantidadProductos: 1 },
              { id: 2, nombre: 'Cerámica de la Puna', cantidadProductos: 1 },
            ],
          });
        }
        if (url.includes('cooperativaId=2')) {
          return respuestaJson({
            productos: [
              {
                id: 2,
                cooperativaId: 2,
                nombre: 'Mate de cerámica',
                precio: 14500,
                stock: 10,
                imagenUrl: null,
              },
            ],
            pagina: 1,
            limite: 12,
          });
        }
        return respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 5,
              imagenUrl: null,
            },
            {
              id: 2,
              cooperativaId: 2,
              nombre: 'Mate de cerámica',
              precio: 14500,
              stock: 10,
              imagenUrl: null,
            },
          ],
          pagina: 1,
          limite: 12,
        });
      });

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Cerámica de la Puna/ }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Cerámica de la Puna/ }));

    await waitFor(() => {
      expect(screen.queryByText('Poncho de llama')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Mate de cerámica')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/productos?pagina=1&limite=12&cooperativaId=2',
      expect.anything(),
    );
  });

  it('permite buscar productos por nombre en el catálogo y muestra mensaje si no hay resultados', async () => {
    abrirCatalogo();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/auth/login') {
          return sesionComprador();
        }
        if (url === '/api/cooperativas') {
          return respuestaJson({ cooperativas: [] });
        }
        if (url.includes('buscar=inexistente')) {
          return respuestaJson({ productos: [], pagina: 1, limite: 12 });
        }
        return respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 5,
              imagenUrl: null,
            },
          ],
          pagina: 1,
          limite: 12,
        });
      });

    renderizarApp();
    completarCredenciales('comprador@feriaandina.org', 'compra1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Buscar producto'), {
      target: { value: 'inexistente' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => {
      expect(screen.getByText('No se encontró el producto')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/productos?pagina=1&limite=12&buscar=inexistente',
      expect.anything(),
    );
  });
});
