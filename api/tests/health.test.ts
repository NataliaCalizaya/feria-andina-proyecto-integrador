import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Pool } from 'mysql2/promise';
import type { Express } from 'express';
import { crearApp } from '../src/app.js';
import { crearBaseDeDatos } from '../src/db.js';

describe('Esqueleto base de la API', () => {
  let db: Pool;
  let app: Express;

  beforeEach(() => {
    db = crearBaseDeDatos();
    app = crearApp(db);
  });

  afterEach(async () => {
    await db.end();
  });

  it('GET /api/health responde 200 con el estado del servicio', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      servicio: 'feria-andina-api',
    });
  });

  it('responde 400 con { error } ante un JSON malformado', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{ "invalido": ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: expect.any(String),
    });
  });
});
