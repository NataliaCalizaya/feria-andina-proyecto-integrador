import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Pool } from 'mysql2/promise';
import type { Express } from 'express';
import { crearApp } from '../../src/app.js';
import { crearBaseDeDatos } from '../../src/db.js';
import { firmarToken } from '../../src/auth/auth.crypto.js';
import { ErrorAplicacion } from '../../src/middlewares/error.middleware.js';
import { validarItemsPedido } from '../../src/pedidos/pedidos.router.js';
import {
  calcularTotalPedido,
  type CrearPedidoInput,
  type ItemPedido,
  type Pedido,
  type PedidosRepository,
} from '../../src/pedidos/pedidos.types.js';
import type { Producto } from '../../src/productos/productos.types.js';

const SECRETO_TEST = 'secreto-pedidos-rf3';

/**
 * Repositorio transaccional en memoria con mutex asíncrono para simular
 * el bloqueo de filas (SELECT ... FOR UPDATE) y rollback atómico de MySQL.
 */
function crearRepositorioPedidosEnMemoria(productosIniciales: Producto[]): {
  repositorio: PedidosRepository;
  productos: Producto[];
  pedidos: Pedido[];
} {
  const productos: Producto[] = productosIniciales.map((p) => ({ ...p }));
  const pedidos: Pedido[] = [];
  let siguientePedidoId = 1;
  let siguienteItemId = 1;
  let colaTransacciones: Promise<void> = Promise.resolve();

  function ejecutarEnTransaccion<T>(operacion: () => Promise<T>): Promise<T> {
    const anterior = colaTransacciones;
    let liberar!: () => void;
    colaTransacciones = new Promise<void>((resolve) => {
      liberar = resolve;
    });

    return anterior.then(async () => {
      try {
        return await operacion();
      } finally {
        liberar();
      }
    });
  }

  const repositorio: PedidosRepository = {
    async crearConStock(datos: CrearPedidoInput): Promise<Pedido> {
      return ejecutarEnTransaccion(async () => {
        const snapshotStock = new Map<number, number>(
          productos.map((p) => [p.id, p.stock]),
        );

        try {
          // Simula latencia asíncrona de consulta SQL dentro de la transacción.
          await new Promise<void>((resolve) => setTimeout(resolve, 15));

          let cooperativaId: number | null = null;
          const seleccionados: Array<{
            producto: Producto;
            cantidad: number;
          }> = [];

          for (const item of datos.items) {
            const producto = productos.find((p) => p.id === item.productoId);
            if (!producto) {
              throw new ErrorAplicacion(
                404,
                `Producto #${item.productoId} no encontrado.`,
              );
            }

            if (cooperativaId === null) {
              cooperativaId = producto.cooperativaId;
            } else if (cooperativaId !== producto.cooperativaId) {
              throw new ErrorAplicacion(
                400,
                'Todos los productos de un pedido deben pertenecer a la misma cooperativa.',
              );
            }

            if (producto.stock < item.cantidad) {
              throw new ErrorAplicacion(
                409,
                `Stock insuficiente para "${producto.nombre}" (disponible: ${producto.stock}, solicitado: ${item.cantidad}).`,
              );
            }

            seleccionados.push({ producto, cantidad: item.cantidad });
          }

          if (cooperativaId === null) {
            throw new ErrorAplicacion(
              400,
              'El pedido debe incluir al menos un producto.',
            );
          }

          const itemsPedido: ItemPedido[] = [];
          for (const { producto, cantidad } of seleccionados) {
            producto.stock -= cantidad;
            itemsPedido.push({
              id: siguienteItemId++,
              productoId: producto.id,
              nombre: producto.nombre,
              cantidad,
              precioUnitario: producto.precio,
              subtotal: cantidad * producto.precio,
            });
          }

          const pedido: Pedido = {
            id: siguientePedidoId++,
            cooperativaId,
            compradorId: datos.compradorId,
            estado: 'recibido',
            creadoEn: new Date().toISOString(),
            items: itemsPedido,
            total: calcularTotalPedido(itemsPedido),
          };

          pedidos.push(pedido);
          return pedido;
        } catch (err: unknown) {
          // Rollback completo de stock si falla cualquier paso.
          for (const producto of productos) {
            const original = snapshotStock.get(producto.id);
            if (original !== undefined) {
              producto.stock = original;
            }
          }
          throw err;
        }
      });
    },

    async buscarPorId(id: number): Promise<Pedido | null> {
      return pedidos.find((p) => p.id === id) ?? null;
    },
  };

  return { repositorio, productos, pedidos };
}

describe('RF3 · Helpers de validación y totales de pedidos', () => {
  it('calcula correctamente el total del pedido', () => {
    const total = calcularTotalPedido([
      { cantidad: 2, precioUnitario: 15000 },
      { cantidad: 3, precioUnitario: 4000 },
    ]);
    expect(total).toBe(42000);
  });

  it('valida ítems y consolida cantidades de productos duplicados', () => {
    const resultado = validarItemsPedido({
      items: [
        { productoId: 1, cantidad: 2 },
        { productoId: 1, cantidad: 3 },
        { productoId: 2, cantidad: 1 },
      ],
    });

    expect(resultado).toEqual([
      { productoId: 1, cantidad: 5 },
      { productoId: 2, cantidad: 1 },
    ]);
  });

  it('rechaza payloads sin ítems o con cantidades inválidas', () => {
    expect(validarItemsPedido({})).toBeNull();
    expect(validarItemsPedido({ items: [] })).toBeNull();
    expect(
      validarItemsPedido({ items: [{ productoId: 1, cantidad: 0 }] }),
    ).toBeNull();
    expect(
      validarItemsPedido({ items: [{ productoId: 1, cantidad: 1.5 }] }),
    ).toBeNull();
  });
});

describe('RF3 · Endpoints de pedidos (/api/pedidos)', () => {
  let db: Pool;
  let app: Express;
  let productosEstado: Producto[];

  const tokenComprador1 = firmarToken(
    {
      id: 10,
      email: 'comprador1@feriaandina.org',
      rol: 'comprador',
      cooperativaId: null,
    },
    SECRETO_TEST,
  );
  const tokenComprador2 = firmarToken(
    {
      id: 11,
      email: 'comprador2@feriaandina.org',
      rol: 'comprador',
      cooperativaId: null,
    },
    SECRETO_TEST,
  );
  const tokenCoop1 = firmarToken(
    {
      id: 1,
      email: 'coop1@feriaandina.org',
      rol: 'cooperativa',
      cooperativaId: 1,
    },
    SECRETO_TEST,
  );
  const tokenCoop2 = firmarToken(
    {
      id: 2,
      email: 'coop2@feriaandina.org',
      rol: 'cooperativa',
      cooperativaId: 2,
    },
    SECRETO_TEST,
  );

  beforeEach(() => {
    db = crearBaseDeDatos();
    const entorno = crearRepositorioPedidosEnMemoria([
      {
        id: 1,
        cooperativaId: 1,
        nombre: 'Poncho de llama',
        precio: 85000,
        stock: 5,
      },
      {
        id: 2,
        cooperativaId: 1,
        nombre: 'Camino de mesa',
        precio: 30000,
        stock: 2,
      },
      {
        id: 3,
        cooperativaId: 2,
        nombre: 'Mate de cerámica',
        precio: 14000,
        stock: 10,
      },
    ]);
    productosEstado = entorno.productos;
    app = crearApp(db, {
      pedidosRepository: entorno.repositorio,
      authSecret: SECRETO_TEST,
    });
  });

  afterEach(async () => {
    await db.end();
  });

  it('POST /api/pedidos devuelve 201, descuenta stock y calcula subtotales y total', async () => {
    const res = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenComprador1}`)
      .send({
        items: [
          { productoId: 1, cantidad: 2 },
          { productoId: 2, cantidad: 1 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      pedido: {
        id: 1,
        cooperativaId: 1,
        compradorId: 10,
        estado: 'recibido',
        creadoEn: expect.any(String),
        items: [
          {
            id: 1,
            productoId: 1,
            nombre: 'Poncho de llama',
            cantidad: 2,
            precioUnitario: 85000,
            subtotal: 170000,
          },
          {
            id: 2,
            productoId: 2,
            nombre: 'Camino de mesa',
            cantidad: 1,
            precioUnitario: 30000,
            subtotal: 30000,
          },
        ],
        total: 200000,
      },
    });
    expect(productosEstado[0]?.stock).toBe(3);
    expect(productosEstado[1]?.stock).toBe(1);
  });

  it('POST /api/pedidos devuelve 401 sin token y 403 si el rol es cooperativa', async () => {
    const resSinToken = await request(app)
      .post('/api/pedidos')
      .send({ items: [{ productoId: 1, cantidad: 1 }] });
    expect(resSinToken.status).toBe(401);
    expect(resSinToken.body).toEqual({ error: expect.any(String) });

    const resCoop = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenCoop1}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }] });
    expect(resCoop.status).toBe(403);
    expect(resCoop.body).toEqual({ error: expect.any(String) });
  });

  it('POST /api/pedidos devuelve 400 si el payload es inválido o mezcla cooperativas', async () => {
    const resVacio = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenComprador1}`)
      .send({ items: [] });
    expect(resVacio.status).toBe(400);

    const resMezclado = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenComprador1}`)
      .send({
        items: [
          { productoId: 1, cantidad: 1 },
          { productoId: 3, cantidad: 1 },
        ],
      });
    expect(resMezclado.status).toBe(400);
    expect(resMezclado.body).toEqual({ error: expect.any(String) });
  });

  it('POST /api/pedidos devuelve 404 si un producto no existe', async () => {
    const res = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenComprador1}`)
      .send({ items: [{ productoId: 999, cantidad: 1 }] });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  it('POST /api/pedidos devuelve 409 por falta de stock y hace rollback completo', async () => {
    const res = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenComprador1}`)
      .send({
        items: [
          { productoId: 1, cantidad: 2 },
          { productoId: 2, cantidad: 5 },
        ],
      });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: expect.any(String) });
    // Rollback verificado: el producto 1 no perdió stock.
    expect(productosEstado[0]?.stock).toBe(5);
    expect(productosEstado[1]?.stock).toBe(2);
  });

  it('concurrencia: dos pedidos simultáneos sobre el mismo producto no superan el stock', async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/pedidos')
        .set('Authorization', `Bearer ${tokenComprador1}`)
        .send({ items: [{ productoId: 1, cantidad: 3 }] }),
      request(app)
        .post('/api/pedidos')
        .set('Authorization', `Bearer ${tokenComprador2}`)
        .send({ items: [{ productoId: 1, cantidad: 3 }] }),
    ]);

    const codigos = [res1.status, res2.status].sort((a, b) => a - b);
    expect(codigos).toEqual([201, 409]);
    // Stock inicial 5 - 3 unidades del único pedido confirmado = 2.
    expect(productosEstado[0]?.stock).toBe(2);
  });

  it('GET /api/pedidos/:id aplica control de acceso por comprador y cooperativa', async () => {
    const creado = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenComprador1}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }] });
    expect(creado.status).toBe(201);

    const resPropio = await request(app)
      .get('/api/pedidos/1')
      .set('Authorization', `Bearer ${tokenComprador1}`);
    expect(resPropio.status).toBe(200);

    const resCoopPropia = await request(app)
      .get('/api/pedidos/1')
      .set('Authorization', `Bearer ${tokenCoop1}`);
    expect(resCoopPropia.status).toBe(200);

    const resOtroComprador = await request(app)
      .get('/api/pedidos/1')
      .set('Authorization', `Bearer ${tokenComprador2}`);
    expect(resOtroComprador.status).toBe(403);

    const resOtraCoop = await request(app)
      .get('/api/pedidos/1')
      .set('Authorization', `Bearer ${tokenCoop2}`);
    expect(resOtraCoop.status).toBe(403);

    const resInexistente = await request(app)
      .get('/api/pedidos/999')
      .set('Authorization', `Bearer ${tokenComprador1}`);
    expect(resInexistente.status).toBe(404);
  });
});
