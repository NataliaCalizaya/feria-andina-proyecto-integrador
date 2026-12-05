import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import type { ErrorApi } from '../middlewares/error.middleware.js';
import { firmarToken, verificarPassword } from './auth.crypto.js';
import { crearMiddlewareAutenticacion } from './auth.middleware.js';
import type {
  AuthRepository,
  CredencialesLogin,
  RespuestaLogin,
  RespuestaMe,
} from './auth.types.js';

const EMAIL_BASICO_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarCredencialesLogin(body: unknown): CredencialesLogin | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const candidato = body as Record<string, unknown>;
  if (
    typeof candidato.email !== 'string' ||
    typeof candidato.password !== 'string'
  ) {
    return null;
  }

  const email = candidato.email.trim().toLowerCase();
  const password = candidato.password;

  if (!EMAIL_BASICO_REGEX.test(email) || password.length === 0) {
    return null;
  }

  return { email, password };
}

export function crearAuthRouter(
  repositorio: AuthRepository,
  secreto: string,
): Router {
  const router = Router();
  const requerirAutenticacion = crearMiddlewareAutenticacion(secreto);

  router.post(
    '/login',
    async (
      req: Request,
      res: Response<RespuestaLogin | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const credenciales = validarCredencialesLogin(req.body);
        if (!credenciales) {
          res.status(400).json({
            error: 'Debés ingresar un email válido y una contraseña.',
          });
          return;
        }

        const usuario = await repositorio.buscarPorEmail(credenciales.email);
        if (
          !usuario ||
          !verificarPassword(credenciales.password, usuario.passwordHash)
        ) {
          res.status(401).json({
            error: 'Credenciales inválidas.',
          });
          return;
        }

        const usuarioPublico = {
          id: usuario.id,
          email: usuario.email,
          rol: usuario.rol,
          cooperativaId: usuario.cooperativaId,
        };
        const token = firmarToken(usuarioPublico, secreto);

        res.status(200).json({
          token,
          usuario: usuarioPublico,
        });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  router.get(
    '/me',
    requerirAutenticacion,
    async (
      req: Request,
      res: Response<RespuestaMe | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const usuarioToken = req.usuario;
        if (!usuarioToken) {
          res.status(401).json({
            error: 'Se requiere autenticación para acceder a este recurso.',
          });
          return;
        }

        const usuarioActual = await repositorio.buscarPorId(usuarioToken.id);
        if (!usuarioActual) {
          res.status(401).json({
            error: 'La sesión ya no corresponde a un usuario activo.',
          });
          return;
        }

        res.status(200).json({ usuario: usuarioActual });
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  return router;
}
