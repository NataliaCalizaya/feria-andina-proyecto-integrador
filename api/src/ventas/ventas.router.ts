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
  esMesValido,
  type FiltroVentas,
  type RespuestaResumenVentas,
  type VentasRepository,
} from './ventas.types.js';

function parsearMesQuery(valor: unknown): string | undefined | null {
  if (valor === undefined) {
    return undefined;
  }
  if (typeof valor !== 'string') {
    return null;
  }
  const limpio = valor.trim();
  if (limpio.length === 0) {
    return undefined;
  }
  return esMesValido(limpio) ? limpio : null;
}

export function crearVentasRouter(
  repositorio: VentasRepository,
  secreto: string,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);
  const soloCooperativa = requerirRol('cooperativa');

  router.get(
    '/resumen',
    requerirAutenticacion,
    soloCooperativa,
    async (
      req: Request,
      res: Response<RespuestaResumenVentas | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const usuario = req.usuario;
        if (!usuario || usuario.cooperativaId === null) {
          res.status(403).json({
            error: 'La cuenta de cooperativa no tiene cooperativa asociada.',
          });
          return;
        }

        const mes = parsearMesQuery(req.query.mes);
        if (mes === null) {
          res.status(400).json({
            error: 'El parámetro mes debe tener el formato YYYY-MM.',
          });
          return;
        }

        const filtro: FiltroVentas =
          mes !== undefined
            ? { cooperativaId: usuario.cooperativaId, mes }
            : { cooperativaId: usuario.cooperativaId };

        const resumen = await repositorio.obtenerResumen(filtro);
        res.status(200).json({ resumen });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  return router;
}
