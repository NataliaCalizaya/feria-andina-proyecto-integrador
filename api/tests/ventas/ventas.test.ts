import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Pool } from 'mysql2/promise';
import type { Express } from 'express';
import { crearApp } from '../../src/app.js';
import { crearBaseDeDatos } from '../../src/db.js';
import { firmarToken } from '../../src/auth/auth.crypto.js';
import type { EstadoPedido } from '../../src/pedidos/pedidos.types.js';
import {
  esMesValido,
  type FiltroVentas,
  type ResumenVentas,
  type VentaPorMes,
  type VentaPorProducto,
  type VentasRepository,
} from '../../src/ventas/ventas.types.js';

const SECRETO_TEST = 'secreto-ventas-rf5';

interface PedidoRegistro {
  id: number;
  cooperativaId: number;
  estado: EstadoPedido;
  mes: string;
  items: Array<{
    productoId: number;
    nombre: string;
    cantidad: number;
    precioUnitario: number;
  }>;
}

function crearRepositorioVentasEnMemoria(
  registros: PedidoRegistro[],
): VentasRepository {
  return {
    async obtenerResumen(filtro: FiltroVentas): Promise<ResumenVentas> {
      const filtrados = registros.filter(
        (pedido) =>
          pedido.cooperativaId === filtro.cooperativaId &&
          pedido.estado === 'entregado' &&
          (filtro.mes === undefined || pedido.mes === filtro.mes),
      );

      const mapaProductos = new Map<number, VentaPorProducto>();
      const mapaMeses = new Map<string, VentaPorMes>();

      for (const pedido of filtrados) {
        let mesActual = mapaMeses.get(pedido.mes);
        if (!mesActual) {
          mesActual = {
            mes: pedido.mes,
            pedidosEntregados: 0,
            unidadesVendidas: 0,
            montoTotal: 0,
          };
          mapaMeses.set(pedido.mes, mesActual);
        }
        mesActual.pedidosEntregados += 1;

        for (const item of pedido.items) {
          const subtotal = item.cantidad * item.precioUnitario;
          mesActual.unidadesVendidas += item.cantidad;
          mesActual.montoTotal += subtotal;

          const existente = mapaProductos.get(item.productoId);
          if (existente) {
            existente.unidadesVendidas += item.cantidad;
            existente.montoTotal += subtotal;
          } else {
            mapaProductos.set(item.productoId, {
              productoId: item.productoId,
              nombre: item.nombre,
              unidadesVendidas: item.cantidad,
              montoTotal: subtotal,
            });
          }
        }
      }

      const porProducto = Array.from(mapaProductos.values()).sort(
        (a, b) => b.montoTotal - a.montoTotal || a.productoId - b.productoId,
      );
      const porMes = Array.from(mapaMeses.values()).sort((a, b) =>
        b.mes.localeCompare(a.mes),
      );

      const totalUnidades = porProducto.reduce(
        (acc, item) => acc + item.unidadesVendidas,
        0,
      );
      const totalMonto = porProducto.reduce(
        (acc, item) => acc + item.montoTotal,
        0,
      );

      return {
        mesFiltro: filtro.mes ?? null,
        totalUnidades,
        totalMonto,
        porProducto,
        porMes,
      };
    },
  };
}

describe('RF5 · Validación de formato de mes', () => {
  it('acepta YYYY-MM válidos y rechaza formatos inválidos', () => {
    expect(esMesValido('2026-01')).toBe(true);
    expect(esMesValido('2026-12')).toBe(true);
    expect(esMesValido('2026-00')).toBe(false);
    expect(esMesValido('2026-13')).toBe(false);
    expect(esMesValido('2026-5')).toBe(false);
    expect(esMesValido('diciembre')).toBe(false);
  });
});

describe('RF5 · Panel de ventas (GET /api/ventas/resumen)', () => {
  let db: Pool;
  let app: Express;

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
  const tokenComprador = firmarToken(
    {
      id: 10,
      email: 'comprador@feriaandina.org',
      rol: 'comprador',
      cooperativaId: null,
    },
    SECRETO_TEST,
  );

  beforeEach(() => {
    db = crearBaseDeDatos();
    const ventasRepository = crearRepositorioVentasEnMemoria([
      {
        id: 1,
        cooperativaId: 1,
        estado: 'entregado',
        mes: '2026-11',
        items: [
          {
            productoId: 1,
            nombre: 'Poncho de llama',
            cantidad: 2,
            precioUnitario: 80000,
          },
        ],
      },
      {
        id: 2,
        cooperativaId: 1,
        estado: 'entregado',
        mes: '2026-12',
        items: [
          {
            productoId: 1,
            nombre: 'Poncho de llama',
            cantidad: 1,
            precioUnitario: 85000,
          },
          {
            productoId: 2,
            nombre: 'Camino de mesa',
            cantidad: 3,
            precioUnitario: 30000,
          },
        ],
      },
      {
        id: 3,
        cooperativaId: 1,
        estado: 'preparado',
        mes: '2026-12',
        items: [
          {
            productoId: 2,
            nombre: 'Camino de mesa',
            cantidad: 10,
            precioUnitario: 30000,
          },
        ],
      },
      {
        id: 4,
        cooperativaId: 1,
        estado: 'recibido',
        mes: '2026-12',
        items: [
          {
            productoId: 1,
            nombre: 'Poncho de llama',
            cantidad: 5,
            precioUnitario: 85000,
          },
        ],
      },
      {
        id: 5,
        cooperativaId: 2,
        estado: 'entregado',
        mes: '2026-12',
        items: [
          {
            productoId: 3,
            nombre: 'Mate de cerámica',
            cantidad: 4,
            precioUnitario: 15000,
          },
        ],
      },
    ]);

    app = crearApp(db, {
      ventasRepository,
      authSecret: SECRETO_TEST,
    });
  });

  afterEach(async () => {
    await db.end();
  });

  it('devuelve 401 sin token y 403 para rol comprador', async () => {
    const resSinToken = await request(app).get('/api/ventas/resumen');
    expect(resSinToken.status).toBe(401);
    expect(resSinToken.body).toEqual({ error: expect.any(String) });

    const resComprador = await request(app)
      .get('/api/ventas/resumen')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(resComprador.status).toBe(403);
    expect(resComprador.body).toEqual({ error: expect.any(String) });
  });

  it('devuelve 400 cuando el parámetro mes tiene formato inválido', async () => {
    const res = await request(app)
      .get('/api/ventas/resumen?mes=2026-13')
      .set('Authorization', `Bearer ${tokenCoop1}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  it('agrega ventas por producto y por mes excluyendo pedidos no entregados', async () => {
    const res = await request(app)
      .get('/api/ventas/resumen')
      .set('Authorization', `Bearer ${tokenCoop1}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      resumen: {
        mesFiltro: null,
        totalUnidades: 6,
        totalMonto: 335000,
        porProducto: [
          {
            productoId: 1,
            nombre: 'Poncho de llama',
            unidadesVendidas: 3,
            montoTotal: 245000,
          },
          {
            productoId: 2,
            nombre: 'Camino de mesa',
            unidadesVendidas: 3,
            montoTotal: 90000,
          },
        ],
        porMes: [
          {
            mes: '2026-12',
            pedidosEntregados: 1,
            unidadesVendidas: 4,
            montoTotal: 175000,
          },
          {
            mes: '2026-11',
            pedidosEntregados: 1,
            unidadesVendidas: 2,
            montoTotal: 160000,
          },
        ],
      },
    });
  });

  it('filtra correctamente por ?mes=YYYY-MM', async () => {
    const res = await request(app)
      .get('/api/ventas/resumen?mes=2026-12')
      .set('Authorization', `Bearer ${tokenCoop1}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      resumen: {
        mesFiltro: '2026-12',
        totalUnidades: 4,
        totalMonto: 175000,
        porProducto: [
          {
            productoId: 2,
            nombre: 'Camino de mesa',
            unidadesVendidas: 3,
            montoTotal: 90000,
          },
          {
            productoId: 1,
            nombre: 'Poncho de llama',
            unidadesVendidas: 1,
            montoTotal: 85000,
          },
        ],
        porMes: [
          {
            mes: '2026-12',
            pedidosEntregados: 1,
            unidadesVendidas: 4,
            montoTotal: 175000,
          },
        ],
      },
    });
  });

  it('mantiene aislamiento estricto entre cooperativas', async () => {
    const resCoop2 = await request(app)
      .get('/api/ventas/resumen')
      .set('Authorization', `Bearer ${tokenCoop2}`);

    expect(resCoop2.status).toBe(200);
    expect(resCoop2.body).toEqual({
      resumen: {
        mesFiltro: null,
        totalUnidades: 4,
        totalMonto: 60000,
        porProducto: [
          {
            productoId: 3,
            nombre: 'Mate de cerámica',
            unidadesVendidas: 4,
            montoTotal: 60000,
          },
        ],
        porMes: [
          {
            mes: '2026-12',
            pedidosEntregados: 1,
            unidadesVendidas: 4,
            montoTotal: 60000,
          },
        ],
      },
    });
  });
});
