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
  ActualizarProductoInput,
  ProductosRepository,
  RespuestaEliminacion,
  RespuestaProducto,
  RespuestaProductos,
} from './productos.types.js';

const PAGINA_POR_DEFECTO = 1;
const LIMITE_POR_DEFECTO = 20;
const LIMITE_MAXIMO = 50;
const NOMBRE_MAX_LONGITUD = 150;

function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
    return null;
  }
  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < 1) {
    return null;
  }
  return numero;
}

function parsearPaginacion(query: Request['query']): {
  pagina: number;
  limite: number;
} | null {
  let pagina = PAGINA_POR_DEFECTO;
  let limite = LIMITE_POR_DEFECTO;

  if (query.pagina !== undefined) {
    const paginaParseada = parsearEnteroPositivo(query.pagina);
    if (paginaParseada === null) {
      return null;
    }
    pagina = paginaParseada;
  }

  if (query.limite !== undefined) {
    const limiteParseado = parsearEnteroPositivo(query.limite);
    if (limiteParseado === null || limiteParseado > LIMITE_MAXIMO) {
      return null;
    }
    limite = limiteParseado;
  }

  return { pagina, limite };
}

function validarNombre(valor: unknown): string | null {
  if (typeof valor !== 'string') {
    return null;
  }
  const limpio = valor.trim();
  if (limpio.length === 0 || limpio.length > NOMBRE_MAX_LONGITUD) {
    return null;
  }
  return limpio;
}

function validarEnteroNoNegativo(valor: unknown): number | null {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0) {
    return null;
  }
  return valor;
}

function validarCrearProducto(
  body: unknown,
): { nombre: string; precio: number; stock: number } | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const candidato = body as Record<string, unknown>;
  const nombre = validarNombre(candidato.nombre);
  const precio = validarEnteroNoNegativo(candidato.precio);
  const stock = validarEnteroNoNegativo(candidato.stock);

  if (nombre === null || precio === null || stock === null) {
    return null;
  }

  return { nombre, precio, stock };
}

function validarActualizarProducto(
  body: unknown,
): ActualizarProductoInput | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const candidato = body as Record<string, unknown>;
  const resultado: ActualizarProductoInput = {};
  let tieneCampos = false;

  if (candidato.nombre !== undefined) {
    const nombre = validarNombre(candidato.nombre);
    if (nombre === null) {
      return null;
    }
    resultado.nombre = nombre;
    tieneCampos = true;
  }

  if (candidato.precio !== undefined) {
    const precio = validarEnteroNoNegativo(candidato.precio);
    if (precio === null) {
      return null;
    }
    resultado.precio = precio;
    tieneCampos = true;
  }

  if (candidato.stock !== undefined) {
    const stock = validarEnteroNoNegativo(candidato.stock);
    if (stock === null) {
      return null;
    }
    resultado.stock = stock;
    tieneCampos = true;
  }

  return tieneCampos ? resultado : null;
}

function esErrorDeReferenciaSql(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const codigo = (err as { code?: unknown }).code;
  return codigo === 'ER_ROW_IS_REFERENCED_2' || codigo === 'ER_ROW_IS_REFERENCED';
}

export function crearProductosRouter(
  repositorio: ProductosRepository,
  secreto: string,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);
  const soloCooperativa = requerirRol('cooperativa');

  router.get(
    '/',
    requerirAutenticacion,
    async (
      req: Request,
      res: Response<RespuestaProductos | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const paginacion = parsearPaginacion(req.query);
        if (!paginacion) {
          res.status(400).json({
            error: 'Parámetros de paginación inválidos.',
          });
          return;
        }

        const usuario = req.usuario;
        if (!usuario) {
          res.status(401).json({
            error: 'Se requiere autenticación para acceder a este recurso.',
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
                pagina: paginacion.pagina,
                limite: paginacion.limite,
              };

        const productos = await repositorio.listar(filtro);

        res.status(200).json({
          productos,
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
    soloCooperativa,
    async (
      req: Request,
      res: Response<RespuestaProducto | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const usuario = req.usuario;
        if (!usuario || usuario.cooperativaId === null) {
          res.status(403).json({
            error: 'La cuenta no tiene una cooperativa asociada.',
          });
          return;
        }

        const datos = validarCrearProducto(req.body);
        if (!datos) {
          res.status(400).json({
            error:
              'Datos inválidos: nombre requerido, precio y stock deben ser enteros mayores o iguales a 0.',
          });
          return;
        }

        const producto = await repositorio.crear({
          cooperativaId: usuario.cooperativaId,
          nombre: datos.nombre,
          precio: datos.precio,
          stock: datos.stock,
        });

        res.status(201).json({ producto });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  router.patch(
    '/:id',
    requerirAutenticacion,
    soloCooperativa,
    async (
      req: Request,
      res: Response<RespuestaProducto | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const id = parsearEnteroPositivo(req.params.id);
        if (id === null) {
          res.status(400).json({ error: 'Identificador de producto inválido.' });
          return;
        }

        const datos = validarActualizarProducto(req.body);
        if (!datos) {
          res.status(400).json({
            error:
              'Debés enviar al menos un campo válido (nombre, precio o stock entero >= 0).',
          });
          return;
        }

        const existente = await repositorio.buscarPorId(id);
        if (!existente) {
          res.status(404).json({ error: 'Producto no encontrado.' });
          return;
        }

        if (existente.cooperativaId !== req.usuario?.cooperativaId) {
          res.status(403).json({
            error: 'No tenés acceso a productos de otra cooperativa.',
          });
          return;
        }

        const actualizado = await repositorio.actualizar(id, datos);
        if (!actualizado) {
          res.status(404).json({ error: 'Producto no encontrado.' });
          return;
        }

        res.status(200).json({ producto: actualizado });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  router.delete(
    '/:id',
    requerirAutenticacion,
    soloCooperativa,
    async (
      req: Request,
      res: Response<RespuestaEliminacion | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const id = parsearEnteroPositivo(req.params.id);
        if (id === null) {
          res.status(400).json({ error: 'Identificador de producto inválido.' });
          return;
        }

        const existente = await repositorio.buscarPorId(id);
        if (!existente) {
          res.status(404).json({ error: 'Producto no encontrado.' });
          return;
        }

        if (existente.cooperativaId !== req.usuario?.cooperativaId) {
          res.status(403).json({
            error: 'No tenés acceso a productos de otra cooperativa.',
          });
          return;
        }

        await repositorio.eliminar(id);
        res.status(200).json({ eliminado: true, id });
      } catch (err: unknown) {
        if (esErrorDeReferenciaSql(err)) {
          res.status(409).json({
            error:
              'No se puede eliminar el producto porque tiene pedidos asociados.',
          });
          return;
        }
        next(err);
      }
    },
  );

  return router;
}
