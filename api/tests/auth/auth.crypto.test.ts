import { describe, expect, it } from 'vitest';
import {
  firmarToken,
  hashearPassword,
  verificarPassword,
  verificarToken,
} from '../../src/auth/auth.crypto.js';
import type { UsuarioAutenticado } from '../../src/auth/auth.types.js';

const SECRETO_TEST = 'secreto-pruebas-rf1';

const USUARIO_DEMO: UsuarioAutenticado = {
  id: 1,
  email: 'coop@feriaandina.org',
  rol: 'cooperativa',
  cooperativaId: 1,
};

describe('auth.crypto', () => {
  it('hashea y verifica contraseñas correctamente usando salt único', () => {
    const hash1 = hashearPassword('clave-segura-123');
    const hash2 = hashearPassword('clave-segura-123');

    expect(hash1).not.toBe(hash2);
    expect(verificarPassword('clave-segura-123', hash1)).toBe(true);
    expect(verificarPassword('otra-clave', hash1)).toBe(false);
    expect(verificarPassword('clave-segura-123', 'formato-invalido')).toBe(
      false,
    );
  });

  it('firma y verifica un token válido', () => {
    const ahora = 1_700_000_000;
    const token = firmarToken(USUARIO_DEMO, SECRETO_TEST, 3600, ahora);
    const verificado = verificarToken(token, SECRETO_TEST, ahora + 100);

    expect(verificado).toEqual(USUARIO_DEMO);
  });

  it('rechaza tokens con firma alterada o secreto distinto', () => {
    const ahora = 1_700_000_000;
    const token = firmarToken(USUARIO_DEMO, SECRETO_TEST, 3600, ahora);
    const partes = token.split('.');
    const tokenAlterado = `${partes[0]}.${partes[1]}.firma-invalida`;

    expect(verificarToken(tokenAlterado, SECRETO_TEST, ahora + 10)).toBeNull();
    expect(verificarToken(token, 'otro-secreto', ahora + 10)).toBeNull();
  });

  it('rechaza tokens expirados', () => {
    const ahora = 1_700_000_000;
    const token = firmarToken(USUARIO_DEMO, SECRETO_TEST, 60, ahora);

    expect(verificarToken(token, SECRETO_TEST, ahora + 61)).toBeNull();
  });
});
