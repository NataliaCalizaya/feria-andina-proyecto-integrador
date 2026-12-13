import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import type { Pool } from 'mysql2/promise';
import { crearApp } from '../../src/app.js';
import { crearBaseDeDatos } from '../../src/db.js';
import { firmarToken } from '../../src/auth/auth.crypto.js';
import type {
  ActualizarProductoInput,
  CrearProductoInput,
  FiltroProductos,
  Producto,
  ProductosRepository,
} from '../../src/productos/productos.types.js';

const SECRETO_TEST = 'secreto-supertest-rf2';

function crearRepositorioProductosEnMemoria(
  iniciales: Producto[],
): ProductosRepository {
  const items: Producto[] = iniciales.map((p) => ({ ...p }));
  let siguienteId =
    items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;

  return {
    async listar(filtro: FiltroProductos): Promise<Producto[]> {
      let filtrados =
        filtro.cooperativaId !== undefined
          ? items.filter((p) => p.cooperativaId === filtro.cooperativaId)
          : items;

      if (filtro.buscar !== undefined) {
        const termino = filtro.buscar.toLowerCase();
        filtrados = filtrados.filter((p) =>
          p.nombre.toLowerCase().includes(termino),
        );
      }

      const ordenados = [...filtrados].sort((a, b) => a.id - b.id);
      const inicio = (filtro.pagina - 1) * filtro.limite;
      return ordenados.slice(inicio, inicio + filtro.limite);
    },

    async buscarPorId(id: number): Promise<Producto | null> {
      return items.find((p) => p.id === id) ?? null;
    },

    async crear(datos: CrearProductoInput): Promise<Producto> {
      const nuevo: Producto = {
        id: siguienteId++,
        cooperativaId: datos.cooperativaId,
        nombre: datos.nombre,
        precio: datos.precio,
        stock: datos.stock,
        imagenUrl: datos.imagenUrl ?? null,
      };
      items.push(nuevo);
      return nuevo;
    },

    async actualizar(
      id: number,
      datos: ActualizarProductoInput,
    ): Promise<Producto | null> {
      const indice = items.findIndex((p) => p.id === id);
      if (indice === -1) {
        return null;
      }
      const actual = items[indice];
      if (!actual) {
        return null;
      }
      const actualizado: Producto = {
        ...actual,
        nombre: datos.nombre ?? actual.nombre,
        precio: datos.precio ?? actual.precio,
        stock: datos.stock ?? actual.stock,
        imagenUrl: datos.imagenUrl !== undefined ? datos.imagenUrl : actual.imagenUrl,
      };
      items[indice] = actualizado;
      return actualizado;
    },

    async eliminar(id: number): Promise<boolean> {
      const indice = items.findIndex((p) => p.id === id);
      if (indice === -1) {
        return false;
      }
      items.splice(indice, 1);
      return true;
    },
  };
}

describe('RF2 · ABM de productos y stock (/api/productos)', () => {
  let db: Pool;
  let app: Express;
  let tokenCoop1: string;
  let tokenCoop2: string;
  let tokenComprador: string;

  beforeEach(() => {
    db = crearBaseDeDatos();
    const repo = crearRepositorioProductosEnMemoria([
      {
        id: 1,
        cooperativaId: 1,
        nombre: 'Poncho de llama',
        precio: 85000,
        stock: 8,
        imagenUrl: null,
      },
      {
        id: 2,
        cooperativaId: 2,
        nombre: 'Mate de cerámica',
        precio: 14500,
        stock: 20,
        imagenUrl: null,
      },
    ]);

    app = crearApp(db, {
      productosRepository: repo,
      authSecret: SECRETO_TEST,
    });

    tokenCoop1 = firmarToken(
      {
        id: 1,
        email: 'coop1@feriaandina.org',
        rol: 'cooperativa',
        cooperativaId: 1,
      },
      SECRETO_TEST,
    );
    tokenCoop2 = firmarToken(
      {
        id: 2,
        email: 'coop2@feriaandina.org',
        rol: 'cooperativa',
        cooperativaId: 2,
      },
      SECRETO_TEST,
    );
    tokenComprador = firmarToken(
      {
        id: 3,
        email: 'comprador@feriaandina.org',
        rol: 'comprador',
        cooperativaId: null,
      },
      SECRETO_TEST,
    );
  });

  afterEach(async () => {
    await db.end();
  });

  it('GET /api/productos devuelve 401 sin autenticación', async () => {
    const res = await request(app).get('/api/productos');
    expect(res.status).toBe(401);
  });

  it('GET /api/productos aísla el listado por cooperativa y muestra todo al comprador', async () => {
    const resCoop1 = await request(app)
      .get('/api/productos')
      .set('Authorization', `Bearer ${tokenCoop1}`);

    expect(resCoop1.status).toBe(200);
    expect(resCoop1.body.productos).toHaveLength(1);
    expect(resCoop1.body.productos[0].cooperativaId).toBe(1);

    const resComprador = await request(app)
      .get('/api/productos')
      .set('Authorization', `Bearer ${tokenComprador}`);

    expect(resComprador.status).toBe(200);
    expect(resComprador.body.productos).toHaveLength(2);
  });

  it('POST /api/productos crea producto para la cooperativa y rechaza comprador (403)', async () => {
    const resProhibido = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenComprador}`)
      .send({ nombre: 'Bufanda', precio: 12000, stock: 5 });
    expect(resProhibido.status).toBe(403);

    const resCreado = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ nombre: 'Bufanda andina', precio: 12000, stock: 5 });

    expect(resCreado.status).toBe(201);
    expect(resCreado.body.producto).toMatchObject({
      cooperativaId: 1,
      nombre: 'Bufanda andina',
      precio: 12000,
      stock: 5,
    });
  });

  it('POST /api/productos valida stock entero no negativo y rechaza con 400', async () => {
    const resNegativo = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ nombre: 'Aguayo', precio: 25000, stock: -1 });
    expect(resNegativo.status).toBe(400);

    const resDecimal = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ nombre: 'Aguayo', precio: 25000, stock: 2.5 });
    expect(resDecimal.status).toBe(400);
  });

  it('PATCH /api/productos/:id actualiza producto propio y bloquea otra cooperativa (403)', async () => {
    const resAjeno = await request(app)
      .patch('/api/productos/2')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ stock: 0 });
    expect(resAjeno.status).toBe(403);

    const resPropio = await request(app)
      .patch('/api/productos/1')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ stock: 0 });
    expect(resPropio.status).toBe(200);
    expect(resPropio.body.producto.stock).toBe(0);

    const resInexistente = await request(app)
      .patch('/api/productos/999')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ stock: 3 });
    expect(resInexistente.status).toBe(404);
  });

  it('DELETE /api/productos/:id da de baja producto propio y bloquea otra cooperativa (403)', async () => {
    const resAjeno = await request(app)
      .delete('/api/productos/1')
      .set('Authorization', `Bearer ${tokenCoop2}`);
    expect(resAjeno.status).toBe(403);

    const resEliminado = await request(app)
      .delete('/api/productos/1')
      .set('Authorization', `Bearer ${tokenCoop1}`);
    expect(resEliminado.status).toBe(200);
    expect(resEliminado.body).toEqual({ eliminado: true, id: 1 });
  });

  it('POST /api/productos/imagen sube un PNG válido, lo sirve y permite asociarlo a un producto', async () => {
    const dirTemp = await mkdtemp(path.join(os.tmpdir(), 'feria-andina-img-'));
    const appConImagenes = crearApp(db, {
      productosRepository: crearRepositorioProductosEnMemoria([]),
      authSecret: SECRETO_TEST,
      directorioImagenes: dirTemp,
    });

    try {
      // PNG válido de 1x1 píxel en base64.
      const pngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+8l8AAAAASUVORK5CYII=';

      const resInvalida = await request(appConImagenes)
        .post('/api/productos/imagen')
        .set('Authorization', `Bearer ${tokenCoop1}`)
        .send({
          tipoMime: 'image/png',
          contenidoBase64: Buffer.from('esto no es un png').toString('base64'),
        });
      expect(resInvalida.status).toBe(400);

      const resSubida = await request(appConImagenes)
        .post('/api/productos/imagen')
        .set('Authorization', `Bearer ${tokenCoop1}`)
        .send({
          tipoMime: 'image/png',
          contenidoBase64: pngBase64,
        });
      expect(resSubida.status).toBe(201);
      const imagenUrl = (resSubida.body as { imagenUrl: string }).imagenUrl;
      expect(imagenUrl).toMatch(/^\/api\/uploads\/productos\/[a-z0-9-]+\.png$/);

      const resArchivo = await request(appConImagenes).get(imagenUrl);
      expect(resArchivo.status).toBe(200);

      const resProducto = await request(appConImagenes)
        .post('/api/productos')
        .set('Authorization', `Bearer ${tokenCoop1}`)
        .send({
          nombre: 'Manta tejida',
          precio: 45000,
          stock: 3,
          imagenUrl,
        });
      expect(resProducto.status).toBe(201);
      expect(resProducto.body.producto.imagenUrl).toBe(imagenUrl);
    } finally {
      await rm(dirTemp, { recursive: true, force: true });
    }
  });

  it('GET /api/cooperativas y GET /api/productos?cooperativaId permiten filtrar el catálogo sin romper aislamiento', async () => {
    const appConCoops = crearApp(db, {
      cooperativasRepository: {
        async listar() {
          return [
            { id: 1, nombre: 'Tejedoras del Valle', cantidadProductos: 1 },
            { id: 2, nombre: 'Cerámica de la Puna', cantidadProductos: 1 },
          ];
        },
      },
      productosRepository: crearRepositorioProductosEnMemoria([
        {
          id: 1,
          cooperativaId: 1,
          nombre: 'Poncho de llama',
          precio: 85000,
          stock: 5,
          imagenUrl: null,
        },
        {
          id: 2,
          cooperativaId: 2,
          nombre: 'Mate de cerámica',
          precio: 15000,
          stock: 10,
          imagenUrl: null,
        },
      ]),
      authSecret: SECRETO_TEST,
    });

    const resCoopsSinToken = await request(appConCoops).get('/api/cooperativas');
    expect(resCoopsSinToken.status).toBe(401);

    const resCoops = await request(appConCoops)
      .get('/api/cooperativas')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resCoops.status).toBe(200);
    expect(resCoops.body.cooperativas).toHaveLength(2);

    const resFiltrado = await request(appConCoops)
      .get('/api/productos?cooperativaId=2')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resFiltrado.status).toBe(200);
    expect(resFiltrado.body.productos).toHaveLength(1);
    expect(resFiltrado.body.productos[0].cooperativaId).toBe(2);

    const resInvalido = await request(appConCoops)
      .get('/api/productos?cooperativaId=abc')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resInvalido.status).toBe(400);

    // Una cooperativa sigue viendo únicamente sus propios productos aunque pase ?cooperativaId=2.
    const resCoopAislada = await request(appConCoops)
      .get('/api/productos?cooperativaId=2')
      .set('Authorization', `Bearer ${tokenCoop1}`);
    expect(resCoopAislada.status).toBe(200);
    expect(resCoopAislada.body.productos).toHaveLength(1);
    expect(resCoopAislada.body.productos[0].cooperativaId).toBe(1);
  });

  it('GET /api/productos?buscar= filtra por nombre manteniendo aislamiento por cooperativa', async () => {
    const resComprador = await request(app)
      .get('/api/productos?buscar=mate')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resComprador.status).toBe(200);
    expect(resComprador.body.productos).toHaveLength(1);
    expect(resComprador.body.productos[0].nombre).toBe('Mate de cerámica');

    // Cooperativa 1 busca "mate" (pertenece a Coop 2) y no debe verlo.
    const resCoop1Ajeno = await request(app)
      .get('/api/productos?buscar=mate')
      .set('Authorization', `Bearer ${tokenCoop1}`);
    expect(resCoop1Ajeno.status).toBe(200);
    expect(resCoop1Ajeno.body.productos).toHaveLength(0);

    const resLargo = await request(app)
      .get(`/api/productos?buscar=${'a'.repeat(151)}`)
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resLargo.status).toBe(400);
  });
});
