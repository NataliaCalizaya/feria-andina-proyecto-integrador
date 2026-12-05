import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { crearStore } from '../src/store';

describe('App', () => {
  it('renderiza el encabezado principal de Feria Andina', () => {
    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Feria Andina' }),
    ).toBeInTheDocument();
  });
});
