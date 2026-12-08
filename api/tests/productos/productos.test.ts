import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
      const filtrados =
        filtro.cooperativaId !== undefined
          ? items.filter((p) => p.cooperativaId === filtro.cooperativaId)
          : items;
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
        imagenUrl: null,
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
});
