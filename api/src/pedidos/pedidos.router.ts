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
import {
  esTransicionEstadoValida,
  type EstadoPedido,
  type ItemPedidoInput,
  type PedidosRepository,
  type RespuestaPedido,
  type RespuestaPedidos,
} from './pedidos.types.js';

const PAGINA_POR_DEFECTO = 1;
const LIMITE_POR_DEFECTO = 20;
const LIMITE_MAXIMO = 50;
const ESTADOS_PEDIDO: readonly EstadoPedido[] = [
  'recibido',
  'preparado',
  'entregado',
];

function parsearEnteroPositivoParam(valor: unknown): number | null {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
    return null;
  }
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero >= 1 ? numero : null;
}

function parsearPaginacion(query: Request['query']): {
  pagina: number;
  limite: number;
} | null {
  let pagina = PAGINA_POR_DEFECTO;
  let limite = LIMITE_POR_DEFECTO;

  if (query.pagina !== undefined) {
    const paginaParseada = parsearEnteroPositivoParam(query.pagina);
    if (paginaParseada === null) {
      return null;
    }
    pagina = paginaParseada;
  }

  if (query.limite !== undefined) {
    const limiteParseado = parsearEnteroPositivoParam(query.limite);
    if (limiteParseado === null || limiteParseado > LIMITE_MAXIMO) {
      return null;
    }
    limite = limiteParseado;
  }

  return { pagina, limite };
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

export function validarCambioEstadoPedido(body: unknown): EstadoPedido | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const candidato = body as Record<string, unknown>;
  if (typeof candidato.estado !== 'string') {
    return null;
  }

  return ESTADOS_PEDIDO.includes(candidato.estado as EstadoPedido)
    ? (candidato.estado as EstadoPedido)
    : null;
}

export function crearPedidosRouter(
  repositorio: PedidosRepository,
  secreto: string,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);
  const soloComprador = requerirRol('comprador');
  const soloCooperativa = requerirRol('cooperativa');

  router.get(
    '/',
    requerirAutenticacion,
    async (
      req: Request,
      res: Response<RespuestaPedidos | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const paginacion = parsearPaginacion(req.query);
        if (!paginacion) {
          res.status(400).json({ error: 'Parámetros de paginación inválidos.' });
          return;
        }

        const usuario = req.usuario;
        if (!usuario) {
          res.status(401).json({
            error: 'Se requiere autenticación para consultar los pedidos.',
          });
          return;
        }

        if (usuario.rol === 'cooperativa' && usuario.cooperativaId === null) {
          res.status(403).json({
            error: 'La cuenta de cooperativa no tiene cooperativa asociada.',
          });
          return;
        }

        const filtro =
          usuario.rol === 'cooperativa' && usuario.cooperativaId !== null
            ? {
                cooperativaId: usuario.cooperativaId,
                pagina: paginacion.pagina,
                limite: paginacion.limite,
              }
            : {
                compradorId: usuario.id,
                pagina: paginacion.pagina,
                limite: paginacion.limite,
              };

        const pedidos = await repositorio.listar(filtro);
        res.status(200).json({
          pedidos,
          pagina: paginacion.pagina,
          limite: paginacion.limite,
        });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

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

  router.patch(
    '/:id/estado',
    requerirAutenticacion,
    soloCooperativa,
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

        const estadoNuevo = validarCambioEstadoPedido(req.body);
        if (!estadoNuevo) {
          res.status(400).json({
            error:
              'Debés enviar un estado válido: recibido, preparado o entregado.',
          });
          return;
        }

        const usuario = req.usuario;
        if (!usuario || usuario.cooperativaId === null) {
          res.status(403).json({
            error: 'La cuenta de cooperativa no tiene cooperativa asociada.',
          });
          return;
        }

        const pedido = await repositorio.buscarPorId(id);
        if (!pedido) {
          res.status(404).json({ error: 'Pedido no encontrado.' });
          return;
        }

        if (pedido.cooperativaId !== usuario.cooperativaId) {
          res.status(403).json({
            error: 'No tenés permisos para modificar pedidos de otra cooperativa.',
          });
          return;
        }

        if (!esTransicionEstadoValida(pedido.estado, estadoNuevo)) {
          res.status(409).json({
            error: `No se puede cambiar el estado de "${pedido.estado}" a "${estadoNuevo}".`,
          });
          return;
        }

        const actualizado = await repositorio.cambiarEstado(id, estadoNuevo);
        if (!actualizado) {
          res.status(404).json({ error: 'Pedido no encontrado.' });
          return;
        }

        res.status(200).json({ pedido: actualizado });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  return router;
}
