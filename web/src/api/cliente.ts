export interface ResultadoExitoso<T> {
  ok: true;
  datos: T;
}

export interface ResultadoFallido {
  ok: false;
  codigo: number;
  mensaje: string;
}

export type ResultadoApi<T> = ResultadoExitoso<T> | ResultadoFallido;

export interface OpcionesSolicitud {
  metodo?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  token?: string | null;
  cuerpo?: unknown;
}

const MENSAJE_CONEXION =
  'No se pudo conectar con el servidor de Feria Andina. Intentá nuevamente.';

function leerMensaje(datos: unknown): string | null {
  if (typeof datos !== 'object' || datos === null) {
    return null;
  }
  const candidato = datos as { error?: unknown };
  if (typeof candidato.error === 'string' && candidato.error.trim().length > 0) {
    return candidato.error;
  }
  return null;
}

function mensajePorCodigo(codigo: number): string {
  switch (codigo) {
    case 400:
      return 'Los datos enviados no son válidos. Revisalos e intentá nuevamente.';
    case 401:
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    case 403:
      return 'No tenés permisos para realizar esta operación.';
    case 404:
      return 'No encontramos el recurso solicitado.';
    case 409:
      return 'La operación no se puede completar por un conflicto con los datos actuales.';
    case 500:
      return 'Ocurrió un error en el servidor. Intentá nuevamente.';
    default:
      return MENSAJE_CONEXION;
  }
}

/**
 * Ejecuta una llamada a la API de Feria Andina y normaliza la respuesta.
 * Nunca lanza por errores HTTP: devuelve el código y el mensaje del backend.
 */
export async function solicitarApi<T>(
  ruta: string,
  opciones: OpcionesSolicitud = {},
): Promise<ResultadoApi<T>> {
  const { metodo = 'GET', token = null, cuerpo } = opciones;

  const encabezados: Record<string, string> = {};
  if (cuerpo !== undefined) {
    encabezados['Content-Type'] = 'application/json';
  }
  if (token !== null) {
    encabezados.Authorization = `Bearer ${token}`;
  }

  try {
    const respuesta = await fetch(ruta, {
      method: metodo,
      headers: encabezados,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });

    const texto = await respuesta.text();
    let datos: unknown = null;
    if (texto.length > 0) {
      try {
        datos = JSON.parse(texto) as unknown;
      } catch {
        datos = null;
      }
    }

    if (!respuesta.ok) {
      return {
        ok: false,
        codigo: respuesta.status,
        mensaje: leerMensaje(datos) ?? mensajePorCodigo(respuesta.status),
      };
    }

    return { ok: true, datos: datos as T };
  } catch {
    return { ok: false, codigo: 0, mensaje: MENSAJE_CONEXION };
  }
}
