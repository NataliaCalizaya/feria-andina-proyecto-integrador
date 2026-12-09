import express, { type Express, type Request, type Response } from 'express';
import path from 'node:path';
import type { Pool } from 'mysql2/promise';
import { obtenerSecretoAuth } from './auth/auth.crypto.js';
import { crearAuthRepositoryMySql } from './auth/auth.repository.js';
import { crearAuthRouter } from './auth/auth.router.js';
import type { AuthRepository } from './auth/auth.types.js';
import { crearCooperativasRepositoryMySql } from './cooperativas/cooperativas.repository.js';
import { crearCooperativasRouter } from './cooperativas/cooperativas.router.js';
import type { CooperativasRepository } from './cooperativas/cooperativas.types.js';
import { manejarErrores } from './middlewares/error.middleware.js';
import { crearPedidosRepositoryMySql } from './pedidos/pedidos.repository.js';
import { crearPedidosRouter } from './pedidos/pedidos.router.js';
import type { PedidosRepository } from './pedidos/pedidos.types.js';
import { crearProductosRepositoryMySql } from './productos/productos.repository.js';
import { crearProductosRouter } from './productos/productos.router.js';
import type { ProductosRepository } from './productos/productos.types.js';
import { crearVentasRepositoryMySql } from './ventas/ventas.repository.js';
import { crearVentasRouter } from './ventas/ventas.router.js';
import type { VentasRepository } from './ventas/ventas.types.js';

export interface RespuestaHealth {
  ok: boolean;
  servicio: string;
}

export interface OpcionesApp {
  authRepository?: AuthRepository;
  cooperativasRepository?: CooperativasRepository;
  productosRepository?: ProductosRepository;
  pedidosRepository?: PedidosRepository;
  ventasRepository?: VentasRepository;
  authSecret?: string;
  directorioImagenes?: string;
}

export function crearApp(db: Pool, opciones: OpcionesApp = {}): Express {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  const authRepository = opciones.authRepository ?? crearAuthRepositoryMySql(db);
  const cooperativasRepository =
    opciones.cooperativasRepository ?? crearCooperativasRepositoryMySql(db);
  const productosRepository =
    opciones.productosRepository ?? crearProductosRepositoryMySql(db);
  const pedidosRepository =
    opciones.pedidosRepository ?? crearPedidosRepositoryMySql(db);
  const ventasRepository =
    opciones.ventasRepository ?? crearVentasRepositoryMySql(db);
  const authSecret = opciones.authSecret ?? obtenerSecretoAuth();
  const directorioImagenes =
    opciones.directorioImagenes ??
    path.resolve(process.cwd(), 'uploads', 'productos');

  app.use('/api/uploads/productos', express.static(directorioImagenes));

  app.get('/api/health', (_req: Request, res: Response<RespuestaHealth>): void => {
    res.status(200).json({
      ok: true,
      servicio: 'feria-andina-api',
    });
  });

  app.use('/api/auth', crearAuthRouter(authRepository, authSecret));
  app.use(
    '/api/cooperativas',
    crearCooperativasRouter(cooperativasRepository, authSecret),
  );
  app.use(
    '/api/productos',
    crearProductosRouter(productosRepository, authSecret, directorioImagenes),
  );
  app.use('/api/pedidos', crearPedidosRouter(pedidosRepository, authSecret));
  app.use('/api/ventas', crearVentasRouter(ventasRepository, authSecret));

  app.use(manejarErrores);

  return app;
}
