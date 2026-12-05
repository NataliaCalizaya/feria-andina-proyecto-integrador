import { describe, expect, it } from 'vitest';
import { leerConfiguracionDb } from '../src/db.js';

describe('Configuración de base de datos MySQL', () => {
  it('usa valores por defecto de desarrollo cuando no hay variables de entorno', () => {
    const config = leerConfiguracionDb({});

    expect(config).toEqual({
      host: '127.0.0.1',
      port: 3306,
      user: 'feria_user',
      password: 'feria_pass_dev',
      database: 'feria_andina',
      connectionLimit: 10,
    });
  });

  it('respeta las variables de entorno provistas', () => {
    const config = leerConfiguracionDb({
      DB_HOST: 'mysql',
      DB_PORT: '3307',
      DB_USER: 'admin',
      DB_PASSWORD: 'secret',
      DB_NAME: 'feria_test',
    });

    expect(config).toEqual({
      host: 'mysql',
      port: 3307,
      user: 'admin',
      password: 'secret',
      database: 'feria_test',
      connectionLimit: 10,
    });
  });

  it('lanza error si DB_PORT no es un puerto válido', () => {
    expect(() => leerConfiguracionDb({ DB_PORT: 'no-es-numero' })).toThrow(
      /DB_PORT/,
    );
    expect(() => leerConfiguracionDb({ DB_PORT: '70000' })).toThrow(/DB_PORT/);
  });
});
