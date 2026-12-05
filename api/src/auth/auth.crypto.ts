import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import type { RolUsuario, UsuarioAutenticado } from './auth.types.js';

const PREFIJO_HASH = 'scrypt';
const LONGITUD_SALT_BYTES = 16;
const LONGITUD_CLAVE_BYTES = 64;
const DURACION_TOKEN_SEGUNDOS = 60 * 60 * 8;
const SECRETO_DEV_POR_DEFECTO = 'feria-andina-dev-secret-local';

interface PayloadToken {
  sub: number;
  email: string;
  rol: RolUsuario;
  cooperativaId: number | null;
  exp: number;
}

function esRolValido(valor: unknown): valor is RolUsuario {
  return valor === 'cooperativa' || valor === 'comprador';
}

function esPayloadTokenValido(valor: unknown): valor is PayloadToken {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }

  const candidato = valor as Record<string, unknown>;
  const subValido =
    typeof candidato.sub === 'number' &&
    Number.isSafeInteger(candidato.sub) &&
    candidato.sub >= 1;
  const emailValido =
    typeof candidato.email === 'string' && candidato.email.length > 0;
  const rolValido = esRolValido(candidato.rol);
  const cooperativaValida =
    candidato.cooperativaId === null ||
    (typeof candidato.cooperativaId === 'number' &&
      Number.isSafeInteger(candidato.cooperativaId) &&
      candidato.cooperativaId >= 1);
  const expValido =
    typeof candidato.exp === 'number' && Number.isFinite(candidato.exp);

  return (
    subValido && emailValido && rolValido && cooperativaValida && expValido
  );
}

export function obtenerSecretoAuth(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const secreto = env.AUTH_SECRET?.trim();
  return secreto && secreto.length > 0 ? secreto : SECRETO_DEV_POR_DEFECTO;
}

export function hashearPassword(password: string): string {
  const salt = randomBytes(LONGITUD_SALT_BYTES).toString('hex');
  const derivado = scryptSync(password, salt, LONGITUD_CLAVE_BYTES).toString(
    'hex',
  );
  return `${PREFIJO_HASH}$${salt}$${derivado}`;
}

export function verificarPassword(
  password: string,
  passwordHash: string,
): boolean {
  const partes = passwordHash.split('$');
  if (partes.length !== 3) {
    return false;
  }

  const [prefijo, salt, hashHex] = partes;
  if (prefijo !== PREFIJO_HASH || !salt || !hashHex) {
    return false;
  }

  const esperado = Buffer.from(hashHex, 'hex');
  if (esperado.length !== LONGITUD_CLAVE_BYTES) {
    return false;
  }

  const calculado = scryptSync(password, salt, LONGITUD_CLAVE_BYTES);
  return timingSafeEqual(calculado, esperado);
}

export function firmarToken(
  usuario: UsuarioAutenticado,
  secreto: string,
  duracionSegundos = DURACION_TOKEN_SEGUNDOS,
  ahoraSegundos = Math.floor(Date.now() / 1000),
): string {
  const encabezado = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');
  const payload: PayloadToken = {
    sub: usuario.id,
    email: usuario.email,
    rol: usuario.rol,
    cooperativaId: usuario.cooperativaId,
    exp: ahoraSegundos + duracionSegundos,
  };
  const cuerpo = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const firma = createHmac('sha256', secreto)
    .update(`${encabezado}.${cuerpo}`)
    .digest('base64url');

  return `${encabezado}.${cuerpo}.${firma}`;
}

export function verificarToken(
  token: string,
  secreto: string,
  ahoraSegundos = Math.floor(Date.now() / 1000),
): UsuarioAutenticado | null {
  const partes = token.split('.');
  if (partes.length !== 3) {
    return null;
  }

  const [encabezado, cuerpo, firma] = partes;
  if (!encabezado || !cuerpo || !firma) {
    return null;
  }

  const firmaEsperada = createHmac('sha256', secreto)
    .update(`${encabezado}.${cuerpo}`)
    .digest();
  const firmaRecibida = Buffer.from(firma, 'base64url');

  if (
    firmaRecibida.length !== firmaEsperada.length ||
    !timingSafeEqual(firmaRecibida, firmaEsperada)
  ) {
    return null;
  }

  let decodificado: unknown;
  try {
    const json = Buffer.from(cuerpo, 'base64url').toString('utf8');
    decodificado = JSON.parse(json) as unknown;
  } catch {
    return null;
  }

  if (!esPayloadTokenValido(decodificado)) {
    return null;
  }

  if (decodificado.exp <= ahoraSegundos) {
    return null;
  }

  return {
    id: decodificado.sub,
    email: decodificado.email,
    rol: decodificado.rol,
    cooperativaId: decodificado.cooperativaId,
  };
}
