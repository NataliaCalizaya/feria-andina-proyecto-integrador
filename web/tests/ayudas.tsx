import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { App } from '../src/App';
import { crearStore } from '../src/store';

export function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function renderizarApp(): void {
  render(
    <Provider store={crearStore()}>
      <App />
    </Provider>,
  );
}

export function completarCredenciales(email: string, password: string): void {
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: password },
  });
}

export function enviarLogin(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

export function iniciarSesionComo(
  email: string,
  password: string,
): void {
  completarCredenciales(email, password);
  enviarLogin();
}

export function sesionCooperativa(cooperativaId: number | null = 1): Response {
  return respuestaJson({
    token: 'token-coop',
    usuario: {
      id: 1,
      email: 'coop@feriaandina.org',
      rol: 'cooperativa',
      cooperativaId,
    },
  });
}

export function sesionComprador(): Response {
  return respuestaJson({
    token: 'token-comprador',
    usuario: {
      id: 2,
      email: 'comprador@feriaandina.org',
      rol: 'comprador',
      cooperativaId: null,
    },
  });
}

export const PEDIDO_RECIBIDO = {
  id: 10,
  cooperativaId: 1,
  compradorId: 7,
  estado: 'recibido' as const,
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
};
