import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { crearStore } from '../../src/store';

function simularLoginCooperativa(): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        token: 'token-coop',
        usuario: {
          id: 1,
          email: 'coop@feriaandina.org',
          rol: 'cooperativa',
          cooperativaId: 1,
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ),
  );
}

describe('RF2 · Panel de productos y stock', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lista productos, muestra "Sin stock" cuando stock es 0 y usa teclado numérico en stock', async () => {
    simularLoginCooperativa();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 0,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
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
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.getByLabelText('Stock disponible')).toHaveAttribute(
      'inputmode',
      'numeric',
    );
  });

  it('permite crear, editar y dar de baja un producto', async () => {
    simularLoginCooperativa();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ productos: [], pagina: 1, limite: 20 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ pedidos: [], pagina: 1, limite: 20 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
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
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            producto: {
              id: 10,
              cooperativaId: 1,
              nombre: 'Camino de mesa',
              precio: 32000,
              stock: 5,
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            producto: {
              id: 10,
              cooperativaId: 1,
              nombre: 'Camino de mesa',
              precio: 32000,
              stock: 9,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ eliminado: true, id: 10 }), {
          status: 200,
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
      target: { value: 'coop1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(
        screen.getByText('Todavía no cargaste productos.'),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Nombre del producto'), {
      target: { value: 'Camino de mesa' },
    });
    fireEvent.change(screen.getByLabelText('Precio (ARS)'), {
      target: { value: '32000' },
    });
    fireEvent.change(screen.getByLabelText('Stock disponible'), {
      target: { value: '5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

    await waitFor(() => {
      expect(screen.getByText('Camino de mesa')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar Camino de mesa' }),
    );
    fireEvent.change(screen.getByLabelText('Stock disponible'), {
      target: { value: '9' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(screen.getByText('Stock: 9')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Dar de baja Camino de mesa' }),
    );

    await waitFor(() => {
      expect(screen.queryByText('Camino de mesa')).not.toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(7);
  });
});
