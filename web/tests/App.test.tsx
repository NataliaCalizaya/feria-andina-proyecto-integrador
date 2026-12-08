import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderizarApp } from './ayudas';

describe('App', () => {
  it('muestra el login y la marca de Feria Andina cuando no hay sesión', () => {
    renderizarApp();

    expect(
      screen.getByRole('heading', { name: 'Ingresá a Feria Andina' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Feria Andina' })).toBeInTheDocument();
  });
});
