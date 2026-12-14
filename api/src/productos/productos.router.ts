import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import path from 'node:path';
import {
  crearMiddlewareAutenticacion,
  requerirRol,
} from '../auth/auth.middleware.js';
import type { ErrorApi } from '../middlewares/error.middleware.js';
import {
  guardarImagenProducto,
  validarCargaImagen,
} from './productos.imagenes.js';
import type {
  ActualizarProductoInput,
  ProductosRepository,
  RespuestaEliminacion,
  RespuestaImagenProducto,
  RespuestaProducto,
  RespuestaProductos,
} from './productos.types.js';

const PAGINA_POR_DEFECTO = 1;
const LIMITE_POR_DEFECTO = 20;
const LIMITE_MAXIMO = 50;
const NOMBRE_MAX_LONGITUD = 150;
const IMAGEN_URL_MAX_LONGITUD = 500;
const DIRECTORIO_IMAGENES_POR_DEFECTO = path.resolve(
  process.cwd(),
  'uploads',
  'productos',
);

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

function validarImagenUrl(valor: unknown): string | null | undefined {
  if (valor === undefined) {
    return undefined;
  }
  if (valor === null) {
    return null;
  }
  if (typeof valor !== 'string') {
    return undefined;
  }
  const limpia = valor.trim();
  if (limpia.length === 0) {
    return null;
  }
  if (limpia.length > IMAGEN_URL_MAX_LONGITUD) {
    return undefined;
  }
  const esRutaLocal = /^\/api\/uploads\/productos\/[a-zA-Z0-9._-]+$/.test(limpia);
  const esUrlHttp = /^https?:\/\/.+/.test(limpia);
  return esRutaLocal || esUrlHttp ? limpia : undefined;
}

function validarCrearProducto(
  body: unknown,
): { nombre: string; precio: number; stock: number; imagenUrl: string | null } | null {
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

  let imagenUrl: string | null = null;
  if (candidato.imagenUrl !== undefined) {
    const validada = validarImagenUrl(candidato.imagenUrl);
    if (validada === undefined) {
      return null;
    }
    imagenUrl = validada;
  }

  return { nombre, precio, stock, imagenUrl };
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

  if (candidato.imagenUrl !== undefined) {
    const imagenUrl = validarImagenUrl(candidato.imagenUrl);
    if (imagenUrl === undefined) {
      return null;
    }
    resultado.imagenUrl = imagenUrl;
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
  directorioImagenes = DIRECTORIO_IMAGENES_POR_DEFECTO,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);
  const soloCooperativa = requerirRol('cooperativa');

  router.post(
    '/imagen',
    requerirAutenticacion,
    soloCooperativa,
    async (
      req: Request,
      res: Response<RespuestaImagenProducto | ErrorApi>,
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

        const validacion = validarCargaImagen(req.body);
        if (!validacion.ok) {
          res.status(400).json({ error: validacion.error });
          return;
        }

        const imagenUrl = await guardarImagenProducto(
          directorioImagenes,
          validacion.imagen,
        );
        res.status(201).json({ imagenUrl });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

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

        let cooperativaFiltroComprador: number | undefined;
        if (
          usuario.rol === 'comprador' &&
          req.query.cooperativaId !== undefined
        ) {
          const parsedCoop = parsearEnteroPositivo(req.query.cooperativaId);
          if (parsedCoop === null) {
            res.status(400).json({
              error: 'El parámetro cooperativaId debe ser un entero positivo.',
            });
            return;
          }
          cooperativaFiltroComprador = parsedCoop;
        }

        let buscar: string | undefined;
        if (req.query.buscar !== undefined) {
          if (typeof req.query.buscar !== 'string') {
            res.status(400).json({
              error: 'El parámetro buscar debe ser una cadena de texto.',
            });
            return;
          }
          const limpio = req.query.buscar.trim();
          if (limpio.length > NOMBRE_MAX_LONGITUD) {
            res.status(400).json({
              error: `El parámetro buscar no puede superar ${NOMBRE_MAX_LONGITUD} caracteres.`,
            });
            return;
          }
          if (limpio.length > 0) {
            buscar = limpio;
          }
        }

        const cooperativaIdFiltro =
          usuario.rol === 'cooperativa' && usuario.cooperativaId !== null
            ? usuario.cooperativaId
            : cooperativaFiltroComprador;

        const filtro = {
          pagina: paginacion.pagina,
          limite: paginacion.limite,
          ...(cooperativaIdFiltro !== undefined
            ? { cooperativaId: cooperativaIdFiltro }
            : {}),
          ...(buscar !== undefined ? { buscar } : {}),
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
          imagenUrl: datos.imagenUrl,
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
