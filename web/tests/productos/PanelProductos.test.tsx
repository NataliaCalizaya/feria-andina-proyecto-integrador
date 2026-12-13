import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  completarCredenciales,
  enviarLogin,
  renderizarApp,
  respuestaJson,
  sesionCooperativa,
} from '../ayudas';

function abrirPanelDeProductos(): void {
  window.location.hash = '#/cooperativa/productos';
}

describe('RF2 · Panel de productos y stock', () => {
  it('lista productos, muestra "Sin stock" y usa teclado numérico en stock', async () => {
    abrirPanelDeProductos();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(
        respuestaJson({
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
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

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
    abrirPanelDeProductos();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 20 }))
      .mockResolvedValueOnce(
        respuestaJson(
          {
            producto: {
              id: 10,
              cooperativaId: 1,
              nombre: 'Camino de mesa',
              precio: 32000,
              stock: 5,
            },
          },
          201,
        ),
      )
      .mockResolvedValueOnce(
        respuestaJson({
          producto: {
            id: 10,
            cooperativaId: 1,
            nombre: 'Camino de mesa',
            precio: 32000,
            stock: 9,
          },
        }),
      )
      .mockResolvedValueOnce(respuestaJson({ eliminado: true, id: 10 }));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Todavía no cargaste productos.')).toBeInTheDocument();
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
    expect(screen.getByRole('status')).toHaveTextContent(
      'Producto "Camino de mesa" creado con éxito.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Editar Camino de mesa' }));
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
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar baja' }));

    await waitFor(() => {
      expect(screen.queryByText('Camino de mesa')).not.toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(5);
  });

  it('explica el conflicto cuando no se puede eliminar un producto con pedidos', async () => {
    abrirPanelDeProductos();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 10,
              cooperativaId: 1,
              nombre: 'Camino de mesa',
              precio: 32000,
              stock: 5,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson({ error: 'El producto tiene pedidos asociados.' }, 409),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Camino de mesa')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Dar de baja Camino de mesa' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar baja' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/pedidos asociados/i);
    });
    expect(
      screen.getByRole('button', { name: 'Dar de baja Camino de mesa' }),
    ).toBeInTheDocument();
  });

  it('valida nombre, precio y stock antes de llamar a la API', async () => {
    abrirPanelDeProductos();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 20 }));

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Todavía no cargaste productos.')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Ingresá el nombre del producto.');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('permite subir una imagen al crear un producto y muestra la vista previa', async () => {
    abrirPanelDeProductos();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(respuestaJson({ productos: [], pagina: 1, limite: 20 }))
      .mockResolvedValueOnce(
        respuestaJson(
          { imagenUrl: '/api/uploads/productos/poncho-demo.png' },
          201,
        ),
      )
      .mockResolvedValueOnce(
        respuestaJson(
          {
            producto: {
              id: 25,
              cooperativaId: 1,
              nombre: 'Poncho salteño',
              precio: 90000,
              stock: 4,
              imagenUrl: '/api/uploads/productos/poncho-demo.png',
            },
          },
          201,
        ),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Todavía no cargaste productos.')).toBeInTheDocument();
    });

    const archivoPng = new File(['contenido-png'], 'poncho.png', {
      type: 'image/png',
    });
    fireEvent.change(screen.getByLabelText('Imagen del producto (opcional)'), {
      target: { files: [archivoPng] },
    });

    await waitFor(() => {
      expect(screen.getByAltText('Vista previa del producto')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Nombre del producto'), {
      target: { value: 'Poncho salteño' },
    });
    fireEvent.change(screen.getByLabelText('Precio (ARS)'), {
      target: { value: '90000' },
    });
    fireEvent.change(screen.getByLabelText('Stock disponible'), {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Producto "Poncho salteño" creado con éxito.',
      );
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/productos/imagen',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(screen.getByAltText('Poncho salteño')).toHaveAttribute(
      'src',
      '/api/uploads/productos/poncho-demo.png',
    );
  });

  it('permite buscar por nombre y muestra "No se encontró el producto" si no hay coincidencias', async () => {
    abrirPanelDeProductos();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(sesionCooperativa())
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 8,
              imagenUrl: null,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson({ productos: [], pagina: 1, limite: 20 }),
      )
      .mockResolvedValueOnce(
        respuestaJson({
          productos: [
            {
              id: 1,
              cooperativaId: 1,
              nombre: 'Poncho de llama',
              precio: 85000,
              stock: 8,
              imagenUrl: null,
            },
          ],
          pagina: 1,
          limite: 20,
        }),
      );

    renderizarApp();
    completarCredenciales('coop@feriaandina.org', 'coop1234');
    enviarLogin();

    await waitFor(() => {
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Buscar por nombre'), {
      target: { value: 'inexistente' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => {
      expect(screen.getByText('No se encontró el producto')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/productos?pagina=1&limite=20&buscar=inexistente',
      expect.anything(),
    );

    const botonesLimpiar = screen.getAllByRole('button', {
      name: 'Limpiar búsqueda',
    });
    fireEvent.click(botonesLimpiar[0]!);

    await waitFor(() => {
      expect(screen.getByText('Poncho de llama')).toBeInTheDocument();
    });
  });
});
