import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const TAMANO_MAX_IMAGEN_BYTES = 3 * 1024 * 1024;

type TipoMimeImagen = 'image/jpeg' | 'image/png' | 'image/webp';

const EXTENSION_POR_MIME: Record<TipoMimeImagen, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function esTipoMimePermitido(valor: unknown): valor is TipoMimeImagen {
  return (
    valor === 'image/jpeg' || valor === 'image/png' || valor === 'image/webp'
  );
}

function coincidenMagicBytes(buffer: Buffer, tipoMime: TipoMimeImagen): boolean {
  if (tipoMime === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (tipoMime === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

export interface ImagenDecodificada {
  buffer: Buffer;
  extension: string;
}

export function validarCargaImagen(
  body: unknown,
): { ok: true; imagen: ImagenDecodificada } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, error: 'Debés enviar una imagen válida.' };
  }

  const candidato = body as Record<string, unknown>;
  if (!esTipoMimePermitido(candidato.tipoMime)) {
    return {
      ok: false,
      error: 'Formato no permitido. Usá una imagen JPG, PNG o WebP.',
    };
  }

  if (
    typeof candidato.contenidoBase64 !== 'string' ||
    candidato.contenidoBase64.trim().length === 0
  ) {
    return { ok: false, error: 'El contenido de la imagen está vacío.' };
  }

  const limpio = candidato.contenidoBase64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+=*$/.test(limpio)) {
    return { ok: false, error: 'La imagen enviada no tiene un formato base64 válido.' };
  }

  const buffer = Buffer.from(limpio, 'base64');
  if (buffer.length === 0) {
    return { ok: false, error: 'El archivo de imagen está vacío.' };
  }

  if (buffer.length > TAMANO_MAX_IMAGEN_BYTES) {
    return {
      ok: false,
      error: 'La imagen supera el tamaño máximo permitido de 3 MB.',
    };
  }

  if (!coincidenMagicBytes(buffer, candidato.tipoMime)) {
    return {
      ok: false,
      error: 'El contenido del archivo no coincide con una imagen JPG, PNG o WebP válida.',
    };
  }

  return {
    ok: true,
    imagen: {
      buffer,
      extension: EXTENSION_POR_MIME[candidato.tipoMime],
    },
  };
}

export async function guardarImagenProducto(
  directorio: string,
  imagen: ImagenDecodificada,
): Promise<string> {
  await mkdir(directorio, { recursive: true });
  const nombreArchivo = `${randomUUID()}${imagen.extension}`;
  const rutaCompleta = path.join(directorio, nombreArchivo);
  await writeFile(rutaCompleta, imagen.buffer);
  return `/api/uploads/productos/${nombreArchivo}`;
}
