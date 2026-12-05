import type { NextFunction, Request, Response } from 'express';

export interface ErrorApi {
  error: string;
}

export class ErrorAplicacion extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'ErrorAplicacion';
    this.statusCode = statusCode;
  }
}

function esErrorDeJsonMalformado(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) {
    return false;
  }
  const candidato = err as SyntaxError & { status?: unknown; type?: unknown };
  return candidato.status === 400 || candidato.type === 'entity.parse.failed';
}

export function manejarErrores(
  err: unknown,
  _req: Request,
  res: Response<ErrorApi>,
  _next: NextFunction,
): void {
  if (esErrorDeJsonMalformado(err)) {
    res.status(400).json({
      error: 'El cuerpo de la solicitud no es un JSON válido.',
    });
    return;
  }

  if (err instanceof ErrorAplicacion) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Error interno del servidor.' });
}
