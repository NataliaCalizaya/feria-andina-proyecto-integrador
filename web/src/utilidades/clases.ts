/**
 * Une nombres de clase descartando valores vacíos.
 */
export function cx(...clases: Array<string | false | null | undefined>): string {
  return clases
    .filter((clase): clase is string => typeof clase === 'string' && clase.length > 0)
    .join(' ');
}
