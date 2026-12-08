import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  crearMiddlewareAutenticacion,
  requerirRol,
} from '../auth/auth.middleware.js';
import type { ErrorApi } from '../middlewares/error.middleware.js';
import type {
  ItemPedidoInput,
  PedidosRepository,
  RespuestaPedido,
} from './pedidos.types.js';

function parsearEnteroPositivoParam(valor: unknown): number | null {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
    return null;
  }
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero >= 1 ? numero : null;
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 1;
}

/**
 * Valida el payload de creación de pedido y agrupa ítems repetidos por productoId.
 */
export function validarItemsPedido(body: unknown): ItemPedidoInput[] | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const candidato = body as Record<string, unknown>;
  if (!Array.isArray(candidato.items) || candidato.items.length === 0) {
    return null;
  }

  const cantidadesPorProducto = new Map<number, number>();

  for (const entrada of candidato.items) {
    if (typeof entrada !== 'object' || entrada === null) {
      return null;
    }

    const item = entrada as Record<string, unknown>;
    if (!esEnteroPositivo(item.productoId) || !esEnteroPositivo(item.cantidad)) {
      return null;
    }

    const acumulada = cantidadesPorProducto.get(item.productoId) ?? 0;
    cantidadesPorProducto.set(item.productoId, acumulada + item.cantidad);
  }

  return Array.from(cantidadesPorProducto.entries()).map(
    ([productoId, cantidad]) => ({ productoId, cantidad }),
  );
}

export function crearPedidosRouter(
  repositorio: PedidosRepository,
  secreto: string,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);
  const soloComprador = requerirRol('comprador');

  router.post(
    '/',
    requerirAutenticacion,
    soloComprador,
    async (
      req: Request,
      res: Response<RespuestaPedido | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const usuario = req.usuario;
        if (!usuario) {
          res.status(401).json({
            error: 'Se requiere autenticación para crear un pedido.',
          });
          return;
        }

        const items = validarItemsPedido(req.body);
        if (!items) {
          res.status(400).json({
            error:
              'Debés enviar una lista no vacía de ítems con productoId y cantidad enteros mayores o iguales a 1.',
          });
          return;
        }

        const pedido = await repositorio.crearConStock({
          compradorId: usuario.id,
          items,
        });

        res.status(201).json({ pedido });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  router.get(
    '/:id',
    requerirAutenticacion,
    async (
      req: Request,
      res: Response<RespuestaPedido | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const id = parsearEnteroPositivoParam(req.params.id);
        if (id === null) {
          res.status(400).json({ error: 'Identificador de pedido inválido.' });
          return;
        }

        const usuario = req.usuario;
        if (!usuario) {
          res.status(401).json({
            error: 'Se requiere autenticación para consultar un pedido.',
          });
          return;
        }

        const pedido = await repositorio.buscarPorId(id);
        if (!pedido) {
          res.status(404).json({ error: 'Pedido no encontrado.' });
          return;
        }

        const autorizado =
          (usuario.rol === 'comprador' && pedido.compradorId === usuario.id) ||
          (usuario.rol === 'cooperativa' &&
            usuario.cooperativaId !== null &&
            pedido.cooperativaId === usuario.cooperativaId);

        if (!autorizado) {
          res.status(403).json({
            error: 'No tenés permisos para consultar este pedido.',
          });
          return;
        }

        res.status(200).json({ pedido });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  return router;
}
