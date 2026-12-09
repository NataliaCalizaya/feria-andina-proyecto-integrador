import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import type { ErrorApi } from '../middlewares/error.middleware.js';
import {
  firmarToken,
  hashearPassword,
  verificarPassword,
} from './auth.crypto.js';
import { crearMiddlewareAutenticacion } from './auth.middleware.js';
import type {
  AuthRepository,
  CredencialesLogin,
  RespuestaLogin,
  RespuestaMe,
  RolUsuario,
} from './auth.types.js';

const EMAIL_BASICO_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LONGITUD = 6;
const COOPERATIVA_MAX_LONGITUD = 120;

interface DatosRegistroValidos {
  email: string;
  password: string;
  rol: RolUsuario;
  nombreCooperativa?: string;
}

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

function validarDatosRegistro(
  body: unknown,
): { ok: true; datos: DatosRegistroValidos } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null) {
    return {
      ok: false,
      error: 'Debés completar los datos requeridos para crear tu cuenta.',
    };
  }

  const candidato = body as Record<string, unknown>;
  if (
    typeof candidato.email !== 'string' ||
    typeof candidato.password !== 'string'
  ) {
    return {
      ok: false,
      error: 'Debés ingresar un email válido y una contraseña.',
    };
  }

  const email = candidato.email.trim().toLowerCase();
  if (!EMAIL_BASICO_REGEX.test(email)) {
    return { ok: false, error: 'Ingresá un email válido.' };
  }

  const password = candidato.password;
  if (password.length < PASSWORD_MIN_LONGITUD) {
    return {
      ok: false,
      error: `La contraseña debe tener al menos ${PASSWORD_MIN_LONGITUD} caracteres.`,
    };
  }

  const rolEntrada = candidato.rol ?? 'comprador';
  if (rolEntrada !== 'comprador' && rolEntrada !== 'cooperativa') {
    return {
      ok: false,
      error: 'El rol debe ser "comprador" o "cooperativa".',
    };
  }

  if (rolEntrada === 'cooperativa') {
    if (typeof candidato.nombreCooperativa !== 'string') {
      return {
        ok: false,
        error: 'Indicá el nombre de tu cooperativa para crear la cuenta.',
      };
    }
    const nombreCooperativa = candidato.nombreCooperativa.trim();
    if (
      nombreCooperativa.length === 0 ||
      nombreCooperativa.length > COOPERATIVA_MAX_LONGITUD
    ) {
      return {
        ok: false,
        error: 'El nombre de la cooperativa debe tener entre 1 y 120 caracteres.',
      };
    }

    return {
      ok: true,
      datos: { email, password, rol: rolEntrada, nombreCooperativa },
    };
  }

  return {
    ok: true,
    datos: { email, password, rol: rolEntrada },
  };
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

  router.post(
    '/registro',
    async (
      req: Request,
      res: Response<RespuestaLogin | ErrorApi>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const validacion = validarDatosRegistro(req.body);
        if (!validacion.ok) {
          res.status(400).json({ error: validacion.error });
          return;
        }

        const { email, password, rol, nombreCooperativa } = validacion.datos;

        const existente = await repositorio.buscarPorEmail(email);
        if (existente) {
          res.status(409).json({
            error: 'Ya existe una cuenta registrada con ese email.',
          });
          return;
        }

        const passwordHash = hashearPassword(password);
        const usuario = await repositorio.crearUsuario(
          nombreCooperativa !== undefined
            ? { email, passwordHash, rol, nombreCooperativa }
            : { email, passwordHash, rol },
        );
        const token = firmarToken(usuario, secreto);

        res.status(201).json({
          token,
          usuario,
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
