import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  PEDIDO_RECIBIDO,
  completarCredenciales,
  enviarLogin,
  renderizarApp,
  respuestaJson,
  sesionCooperativa,
} from '../ayudas';

function abrirPedidos(): void {
  window.location.hash = '#/cooperativa/pedidos';
}

function abrirDetallePedido(id: number): void {
  window.location.hash = `#/cooperativa/pedidos/${id}`;
}

const PEDIDO_ENTREGADO = {
  ...PEDIDO_RECIBIDO,
  id: 11,
  estado: 'entregado' as const,
  total: 30000,
};

describe('RF4 · Gestión de estado de pedidos (cooperativa)', () => {
  it('lista los pedidos con su estado y enlace al detalle', async () => {
    abrirPedidos();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(
        respuestaJson({
          pedidos: [PEDIDO_RECIBIDO, PEDIDO_ENTREGADO],
          pagina: 1,
          limite: 20,
        }),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Pedido #10')).toBeInTheDocument();
    });

    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(screen.getByText('Entregado')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ver detalle del pedido #10' }),
    ).toHaveAttribute('href', '#/cooperativa/pedidos/10');
    expect(
      screen.queryByRole('button', { name: 'Marcar como preparado' }),
    ).not.toBeInTheDocument();
  });

  it('avanza el estado del pedido de recibido a preparado y luego a entregado', async () => {
    abrirDetallePedido(10);
    const preparado = { ...PEDIDO_RECIBIDO, estado: 'preparado' as const };
    const entregado = { ...PEDIDO_RECIBIDO, estado: 'entregado' as const };

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ pedido: PEDIDO_RECIBIDO }))
      .mockResolvedValueOnce(respuestaJson({ pedido: preparado }))
      .mockResolvedValueOnce(respuestaJson({ pedido: entregado }));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Pedido #10' }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Marcar como entregado' }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como preparado' }),
    );

    await waitFor(() => {
      expect(screen.getByText('Preparado')).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Marcar como entregado' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como entregado' }),
    );

    await waitFor(() => {
      expect(screen.getByText(/Pedido entregado/)).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('button', { name: 'Marcar como entregado' }),
    ).not.toBeInTheDocument();

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/pedidos/10/estado',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ estado: 'preparado' }),
      }),
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/pedidos/10/estado',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ estado: 'entregado' }),
      }),
    );
  });

  it('muestra "Pedido entregado." sin acciones para pedidos ya entregados', async () => {
    abrirDetallePedido(11);
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ pedido: PEDIDO_ENTREGADO }));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Pedido #11' }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/Pedido entregado/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Marcar como preparado' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Marcar como entregado' }),
    ).not.toBeInTheDocument();
  });

  it('muestra error cuando falla el cambio de estado y conserva el estado real', async () => {
    abrirDetallePedido(5);
    const pedido = { ...PEDIDO_RECIBIDO, id: 5, compradorId: 3, items: [], total: 1000 };
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ pedido }))
      .mockResolvedValueOnce(
        respuestaJson({ error: 'No se puede cambiar el estado.' }, 409),
      )
      .mockResolvedValueOnce(respuestaJson({ pedido }));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Pedido #5' }),
      ).toBeInTheDocument();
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

  it('pagina los pedidos y deshabilita \"Siguiente\" en la última página', async () => {
    abrirPedidos();
    const primeraPagina = Array.from({ length: 20 }, (_, indice) => ({
      ...PEDIDO_RECIBIDO,
      id: indice + 1,
    }));
    const segundaPagina = Array.from({ length: 5 }, (_, indice) => ({
      ...PEDIDO_RECIBIDO,
      id: indice + 21,
    }));

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(
        respuestaJson({ pedidos: primeraPagina, pagina: 1, limite: 20 }),
      )
      .mockResolvedValueOnce(
        respuestaJson({ pedidos: segundaPagina, pagina: 2, limite: 20 }),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Página 1')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await waitFor(() => {
      expect(screen.getByText('Pedido #21')).toBeInTheDocument();
    });
    expect(screen.getByText('Página 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/pedidos?pagina=2&limite=20',
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-coop' },
      }),
    );
  });

  it('cierra la sesión y vuelve al login si la API responde 401', async () => {
    abrirPedidos();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(
        respuestaJson({ error: 'Tu sesión expiró. Volvé a iniciar sesión.' }, 401),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Ingresá a Feria Andina' }),
      ).toBeInTheDocument();
    });
    expect(window.localStorage.getItem('feria-andina.token')).toBeNull();
    expect(window.location.hash).toBe('#/login');
  });

  it('muestra un estado vacío cuando no hay pedidos', async () => {
    abrirPedidos();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ pedidos: [], pagina: 1, limite: 20 }));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('No hay pedidos para mostrar')).toBeInTheDocument();
    });
  });
});
