import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import express, { type Express, type Request, type Response } from 'express';
import request from 'supertest';
import type { Pool } from 'mysql2/promise';
import { crearApp } from '../../src/app.js';
import { crearBaseDeDatos } from '../../src/db.js';
import { hashearPassword } from '../../src/auth/auth.crypto.js';
import {
  crearMiddlewareAutenticacion,
  requerirCooperativaPropia,
  requerirRol,
} from '../../src/auth/auth.middleware.js';
import type {
  AuthRepository,
  CrearUsuarioInput,
  UsuarioAutenticado,
  UsuarioConCredenciales,
} from '../../src/auth/auth.types.js';

const SECRETO_TEST = 'secreto-supertest-rf1';

function crearRepositorioEnMemoria(
  usuariosIniciales: UsuarioConCredenciales[],
): AuthRepository {
  const usuarios = usuariosIniciales.map((u) => ({ ...u }));
  const cooperativas = new Map<string, number>([['Tejedoras del Valle', 1]]);
  let siguienteUsuarioId = usuarios.length + 1;
  let siguienteCoopId = 2;

  return {
    async buscarPorEmail(email: string): Promise<UsuarioConCredenciales | null> {
      return usuarios.find((u) => u.email === email) ?? null;
    },
    async buscarPorId(id: number): Promise<UsuarioAutenticado | null> {
      const encontrado = usuarios.find((u) => u.id === id);
      if (!encontrado) {
        return null;
      }
      return {
        id: encontrado.id,
        email: encontrado.email,
        rol: encontrado.rol,
        cooperativaId: encontrado.cooperativaId,
      };
    },
    async crearUsuario(datos: CrearUsuarioInput): Promise<UsuarioAutenticado> {
      let cooperativaId: number | null = null;
      if (datos.rol === 'cooperativa' && datos.nombreCooperativa) {
        const existente = cooperativas.get(datos.nombreCooperativa);
        if (existente !== undefined) {
          cooperativaId = existente;
        } else {
          cooperativaId = siguienteCoopId++;
          cooperativas.set(datos.nombreCooperativa, cooperativaId);
        }
      }

      const nuevo: UsuarioConCredenciales = {
        id: siguienteUsuarioId++,
        email: datos.email,
        passwordHash: datos.passwordHash,
        rol: datos.rol,
        cooperativaId,
      };
      usuarios.push(nuevo);

      return {
        id: nuevo.id,
        email: nuevo.email,
        rol: nuevo.rol,
        cooperativaId: nuevo.cooperativaId,
      };
    },
  };
}

describe('RF1 · Autenticación y roles (/api/auth)', () => {
  let db: Pool;
  let app: Express;

  const usuariosDemo: UsuarioConCredenciales[] = [
    {
      id: 1,
      email: 'coop@feriaandina.org',
      passwordHash: hashearPassword('coop1234'),
      rol: 'cooperativa',
      cooperativaId: 1,
    },
    {
      id: 2,
      email: 'comprador@feriaandina.org',
      passwordHash: hashearPassword('compra1234'),
      rol: 'comprador',
      cooperativaId: null,
    },
  ];

  beforeEach(() => {
    db = crearBaseDeDatos();
    app = crearApp(db, {
      authRepository: crearRepositorioEnMemoria(usuariosDemo),
      authSecret: SECRETO_TEST,
    });
  });

  afterEach(async () => {
    await db.end();
  });

  it('POST /api/auth/login devuelve 200 con token y usuario ante credenciales válidas', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'COOP@feriaandina.org',
      password: 'coop1234',
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: expect.any(String),
      usuario: {
        id: 1,
        email: 'coop@feriaandina.org',
        rol: 'cooperativa',
        cooperativaId: 1,
      },
    });
  });

  it('POST /api/auth/login devuelve 400 con { error } si faltan campos o el email es inválido', async () => {
    const resSinPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'coop@feriaandina.org' });

    expect(resSinPassword.status).toBe(400);
    expect(resSinPassword.body).toEqual({ error: expect.any(String) });

    const resEmailInvalido = await request(app)
      .post('/api/auth/login')
      .send({ email: 'no-es-email', password: '123' });

    expect(resEmailInvalido.status).toBe(400);
    expect(resEmailInvalido.body).toEqual({ error: expect.any(String) });
  });

  it('POST /api/auth/login devuelve 401 con { error } ante credenciales incorrectas', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'coop@feriaandina.org',
      password: 'password-incorrecta',
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  it('GET /api/auth/me devuelve 401 sin token o con token inválido', async () => {
    const resSinToken = await request(app).get('/api/auth/me');
    expect(resSinToken.status).toBe(401);
    expect(resSinToken.body).toEqual({ error: expect.any(String) });

    const resInvalido = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token.invalido.firma');
    expect(resInvalido.status).toBe(401);
    expect(resInvalido.body).toEqual({ error: expect.any(String) });
  });

  it('GET /api/auth/me devuelve 200 con el usuario autenticado cuando el token es válido', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'comprador@feriaandina.org',
      password: 'compra1234',
    });

    const token = (login.body as { token: string }).token;
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      usuario: {
        id: 2,
        email: 'comprador@feriaandina.org',
        rol: 'comprador',
        cooperativaId: null,
      },
    });
  });

  it('middlewares de autorización devuelven 403 ante rol no permitido o cooperativa ajena', async () => {
    const appProtegida = express();
    const autenticar = crearMiddlewareAutenticacion(SECRETO_TEST);

    appProtegida.get(
      '/solo-cooperativa/:cooperativaId',
      autenticar,
      requerirRol('cooperativa'),
      requerirCooperativaPropia((req: Request) => {
        const valor = Number(req.params.cooperativaId);
        return Number.isSafeInteger(valor) && valor >= 1 ? valor : null;
      }),
      (_req: Request, res: Response) => {
        res.status(200).json({ ok: true });
      },
    );

    const loginComprador = await request(app).post('/api/auth/login').send({
      email: 'comprador@feriaandina.org',
      password: 'compra1234',
    });
    const tokenComprador = (loginComprador.body as { token: string }).token;

    const resRolDenegado = await request(appProtegida)
      .get('/solo-cooperativa/1')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resRolDenegado.status).toBe(403);
    expect(resRolDenegado.body).toEqual({ error: expect.any(String) });

    const loginCoop = await request(app).post('/api/auth/login').send({
      email: 'coop@feriaandina.org',
      password: 'coop1234',
    });
    const tokenCoop = (loginCoop.body as { token: string }).token;

    const resOtraCoop = await request(appProtegida)
      .get('/solo-cooperativa/2')
      .set('Authorization', `Bearer ${tokenCoop}`);
    expect(resOtraCoop.status).toBe(403);
    expect(resOtraCoop.body).toEqual({ error: expect.any(String) });

    const resPropiaCoop = await request(appProtegida)
      .get('/solo-cooperativa/1')
      .set('Authorization', `Bearer ${tokenCoop}`);
    expect(resPropiaCoop.status).toBe(200);
    expect(resPropiaCoop.body).toEqual({ ok: true });
  });

  it('POST /api/auth/registro crea un comprador nuevo (201) y permite iniciar sesión', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      email: 'nuevo@feriaandina.org',
      password: 'clave123',
      rol: 'comprador',
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      token: expect.any(String),
      usuario: {
        id: 3,
        email: 'nuevo@feriaandina.org',
        rol: 'comprador',
        cooperativaId: null,
      },
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'nuevo@feriaandina.org',
      password: 'clave123',
    });
    expect(login.status).toBe(200);
  });

  it('POST /api/auth/registro crea una cooperativa nueva con su nombre (201)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      email: 'telar@feriaandina.org',
      password: 'clave123',
      rol: 'cooperativa',
      nombreCooperativa: 'Telares de Tilcara',
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      token: expect.any(String),
      usuario: {
        id: 3,
        email: 'telar@feriaandina.org',
        rol: 'cooperativa',
        cooperativaId: 2,
      },
    });
  });

  it('POST /api/auth/registro devuelve 400 ante datos inválidos y 409 ante email duplicado', async () => {
    const resCorta = await request(app).post('/api/auth/registro').send({
      email: 'otro@feriaandina.org',
      password: '123',
      rol: 'comprador',
    });
    expect(resCorta.status).toBe(400);
    expect(resCorta.body).toEqual({ error: expect.any(String) });

    const resSinCoop = await request(app).post('/api/auth/registro').send({
      email: 'sincoop@feriaandina.org',
      password: 'clave123',
      rol: 'cooperativa',
    });
    expect(resSinCoop.status).toBe(400);
    expect(resSinCoop.body).toEqual({ error: expect.any(String) });

    const resDuplicado = await request(app).post('/api/auth/registro').send({
      email: 'coop@feriaandina.org',
      password: 'clave123',
      rol: 'comprador',
    });
    expect(resDuplicado.status).toBe(409);
    expect(resDuplicado.body).toEqual({ error: expect.any(String) });
  });
});
