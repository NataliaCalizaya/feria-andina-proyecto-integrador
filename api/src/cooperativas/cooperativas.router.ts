import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { crearMiddlewareAutenticacion } from '../auth/auth.middleware.js';
import type { ErrorApi } from '../middlewares/error.middleware.js';
import type {
  CooperativasRepository,
  RespuestaCooperativas,
} from './cooperativas.types.js';

export function crearCooperativasRouter(
  repositorio: CooperativasRepository,
  secreto: string,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);

  router.get(
    '/',
    requerirAutenticacion,
    async (
      _req: Request,
      res: Response<RespuestaCooperativas | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const cooperativas = await repositorio.listar();
        res.status(200).json({ cooperativas });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  return router;
}
