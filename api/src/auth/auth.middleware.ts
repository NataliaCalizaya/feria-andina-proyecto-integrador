import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ErrorApi } from '../middlewares/error.middleware.js';
import { verificarToken } from './auth.crypto.js';
import type { RolUsuario, UsuarioAutenticado } from './auth.types.js';

declare module 'express-serve-static-core' {
  interface Request {
    usuario?: UsuarioAutenticado;
  }
}

function extraerTokenBearer(encabezado: string | undefined): string | null {
  if (!encabezado) {
    return null;
  }

  const partes = encabezado.trim().split(/\s+/);
  if (partes.length !== 2) {
    return null;
  }

  const [esquema, token] = partes;
  if (!esquema || esquema.toLowerCase() !== 'bearer' || !token) {
    return null;
  }

  return token;
}

export function crearMiddlewareAutenticacion(secreto: string): RequestHandler {
  return (req: Request, res: Response<ErrorApi>, next: NextFunction): void => {
    const token = extraerTokenBearer(req.header('authorization'));
    if (!token) {
      res.status(401).json({
        error: 'Se requiere un token de autenticación válido.',
      });
      return;
    }

    const usuario = verificarToken(token, secreto);
    if (!usuario) {
      res.status(401).json({
        error: 'Token inválido o expirado.',
      });
      return;
    }

    req.usuario = usuario;
    next();
  };
}

export function requerirRol(...rolesPermitidos: RolUsuario[]): RequestHandler {
  return (req: Request, res: Response<ErrorApi>, next: NextFunction): void => {
    if (!req.usuario) {
      res.status(401).json({
        error: 'Se requiere autenticación para acceder a este recurso.',
      });
      return;
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      res.status(403).json({
        error: 'No tenés permisos para realizar esta operación.',
      });
      return;
    }

    next();
  };
}

export function requerirCooperativaPropia(
  obtenerCooperativaId: (req: Request) => number | null,
): RequestHandler {
  return (req: Request, res: Response<ErrorApi>, next: NextFunction): void => {
    if (!req.usuario) {
      res.status(401).json({
        error: 'Se requiere autenticación para acceder a este recurso.',
      });
      return;
    }

    const cooperativaObjetivo = obtenerCooperativaId(req);
    if (
      req.usuario.rol !== 'cooperativa' ||
      req.usuario.cooperativaId === null ||
      cooperativaObjetivo === null ||
      req.usuario.cooperativaId !== cooperativaObjetivo
    ) {
      res.status(403).json({
        error: 'No tenés acceso a recursos de otra cooperativa.',
      });
      return;
    }

    next();
  };
}
